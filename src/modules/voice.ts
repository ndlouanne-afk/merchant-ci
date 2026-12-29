import { pipeline } from "@xenova/transformers";
import ffmpeg from "ffmpeg-static";
import fs from "fs";
import path from "path";
import { execFileSync } from "node:child_process";
import type { Agent } from "../core/agent.js";
import * as wwj from "whatsapp-web.js";
const MessageMedia: any = (wwj as any).default?.MessageMedia ?? (wwj as any).MessageMedia;

const TMP_DIR = path.resolve("tmp");
fs.mkdirSync(TMP_DIR, { recursive: true });

let whisper: any = null;

async function getWhisper() {
  if (!whisper) {
    whisper = await pipeline("automatic-speech-recognition", "Xenova/whisper-base");
  }
  return whisper;
}

export function isVoiceMessage(msg: any): boolean {
  const t = (msg.type ?? "").toLowerCase();
  return t === "ptt" || t === "audio" || t === "voice";
}

export async function transcribeAudio(pcmBuffer: Buffer): Promise<string> {
  const transcriber = await getWhisper();
  // Passer les échantillons audio directement (Float32Array) pour contourner
  // l'absence d'AudioContext dans Node.js (Xenova transformers ne peut pas
  // lire un fichier par chemin sans AudioContext).
  const samples = new Float32Array(pcmBuffer.length / 4);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = pcmBuffer.readFloatLE(i * 4);
  }
  const output = await transcriber(samples);
  return (output?.text ?? "").trim();
}

export function synthesizeSpeech(text: string, outPath: string): void {
  // Windows System.Speech.Synthesis via PowerShell
  const safeText = String(text).replace(/'/g, "''");
  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SetOutputToWaveFile('${outPath}')
$synth.Speak('${safeText}')
$synth.Dispose()
`;
  const tmpPs = path.join(TMP_DIR, "tts.ps1");
  fs.writeFileSync(tmpPs, psScript, "utf8");
  execFileSync("powershell.exe", ["-ExecutionPolicy", "Bypass", "-File", tmpPs], { stdio: "pipe" });
}

export async function handleVoiceMessage(msg: any, agent: Agent, client: any): Promise<void> {
  try {
    const media = await msg.downloadMedia();
    if (!media || !media.data) {
      await client.sendMessage(msg.from, "Je n'ai pas pu télécharger votre message vocal.");
      return;
    }

    const audioPath = path.join(TMP_DIR, `voice-${Date.now()}.ogg`);
    const rawPath = path.join(TMP_DIR, `voice-${Date.now()}.f32`);
    fs.writeFileSync(audioPath, Buffer.from(media.data, "base64"));

    // Conversion ffmpeg avec gestion d'erreur
    try {
      execFileSync(ffmpeg as unknown as string, ["-y", "-i", audioPath, "-ar", "16000", "-ac", "1", "-f", "f32le", rawPath], { stdio: "pipe" });
    } catch (err) {
      console.error("Erreur ffmpeg:", err);
      await client.sendMessage(msg.from, "Erreur de conversion audio. Veuillez réessayer.");
      return;
    }

    const pcmBuffer = fs.readFileSync(rawPath);
    const text = await transcribeAudio(pcmBuffer);
    if (!text) {
      await client.sendMessage(msg.from, "Je n'ai pas compris votre message vocal. Pouvez-vous répéter ?");
      return;
    }

    // Confirmer la transcription par texte
    await client.sendMessage(msg.from, `🎙️ J'ai compris : "${text}"`);

    // Traiter via l'intelligence de chat (négociation, commande, catalogue…)
    const { handleChat } = await import("../chat-handler.js");
    const result = await handleChat(agent, msg.from, text);

    // Réponse texte
    await client.sendMessage(msg.from, result.reply);

    // Réponse vocale (TTS)
    const ttsPath = path.join(TMP_DIR, `reply-${Date.now()}.wav`);
    synthesizeSpeech(result.reply, ttsPath);

    const mediaOut = new MessageMedia("audio/wav", fs.readFileSync(ttsPath, "base64"), "reply.wav");
    await client.sendMessage(msg.from, mediaOut, { caption: result.reply });

    // Nettoyage des fichiers temporaires
    for (const f of [audioPath, rawPath, ttsPath]) {
      try { fs.unlinkSync(f); } catch {}
    }
  } catch (err) {
    console.error("Erreur voix:", err);
    try {
      await client.sendMessage(msg.from, "Désolé, j'ai eu un problème avec votre message vocal.");
    } catch {}
  }
}
