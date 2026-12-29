import { Agent } from "./core/agent.js";
import { StockModule } from "./modules/stock/module.js";
import { OrderModule } from "./modules/orders.js";
import { ComptabiliteModule } from "./modules/comptabilite.js";
import { MarketingModule } from "./modules/marketing.js";
import { PricingModule } from "./modules/pricing.js";
import { AnalyseModule } from "./modules/analyse.js";
import { SupportModule } from "./modules/support.js";
import { ConformiteModule } from "./modules/conformite.js";
import { OutilsModule } from "./modules/outils.js";
import { NotificationsModule } from "./modules/notifications.js";
import { AbonnementModule } from "./modules/abonnement.js";
import { AutomatisationModule } from "./modules/automatisation.js";
import { WhatsAppWebAdapter } from "./adapters/whatsapp-web.js";
import { isVoiceMessage, handleVoiceMessage } from "./modules/voice.js";
import qrcodeTerminal from "qrcode-terminal";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";

async function startWhatsAppBot() {
  console.log("ðŸš€ DÃ©marrage de l'Agent IA merchant.ci sur WhatsApp...");

  const agent = new Agent({ dbPath: "merchant.db" });
  agent.use(new StockModule());
  agent.use(new OrderModule());
  agent.use(new ComptabiliteModule());
  agent.use(new MarketingModule());
  agent.use(new PricingModule());
  agent.use(new AnalyseModule());
  agent.use(new SupportModule());
  agent.use(new ConformiteModule());
  agent.use(new OutilsModule());
  agent.use(new AutomatisationModule());
  agent.use(new NotificationsModule());
  agent.use(new AbonnementModule());

  await agent.bootstrap();

  const waAdapter = new WhatsAppWebAdapter();

  // Custom initialization with QR code rendering using qrcode-terminal
  const wwj = await import("whatsapp-web.js");
  const Client = (wwj as any).default?.Client ?? (wwj as any).Client;
  const LocalAuth = (wwj as any).default?.LocalAuth ?? (wwj as any).LocalAuth;

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: "merchant-ci-bot" }),
    puppeteer: { headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"], executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || (process.platform === "win32" ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" : undefined) },
  });

  client.on("qr", async (qr: string) => {
    console.log("\n================================================");
    console.log("ðŸ“± SCANNEZ CE QR CODE AVEC VOTRE WHATSAPP (+225 07 00 75 96 87) :");
    console.log("================================================\n");

    const qrPath = path.resolve("qr-code-merchant-ci.png");
    await QRCode.toFile(qrPath, qr, { width: 300, margin: 2, color: { dark: "#000000", light: "#ffffff" } });
    console.log(`QR code généré.`);

    try {
      const { MessageMedia } = await import("whatsapp-web.js");
      const media = MessageMedia.fromFilePath(qrPath);
      await client.sendMessage("2250700759687@c.us", media, { caption: "🤖 Code QR merchant.ci" });
    } catch (err) {
      console.error("Erreur envoi QR WhatsApp:", err);
    }
    console.log(`ðŸ–¼ï¸  QR code enregistrÃ© dans : ${qrPath}`);
    console.log(`ðŸ‘‰ Ouvrez ce fichier sur votre ordinateur et scannez-le avec WhatsApp.`);

    qrcodeTerminal.generate(qr, { small: true });
    console.log("\n");
  });

  client.on("ready", () => {
    console.log("merchant.ci est connecte et actif sur WhatsApp !");
    // Wire the WhatsApp sender into the notifications module
    const notif = agent.getModuleSync<any>("notifications");
    if (notif?.setWhatsAppSender) {
      notif.setWhatsAppSender(async (to: string, message: string) => {
        try {
          const chatId = to.includes("@") ? to : `${to}@c.us`;
          await client.sendMessage(chatId, message);
          return true;
        } catch (err) {
          console.error("Erreur envoi notification WhatsApp:", err);
          return false;
        }
      });
    }
    // Rappels essai / restriction à J+30 partagent le même expéditeur
    const abonnement = agent.getModuleSync<any>("abonnement");
    if (abonnement?.setWhatsAppSender) {
      abonnement.setWhatsAppSender(async (to: string, message: string) => {
        try {
          const chatId = to.includes("@") ? to : `${to}@c.us`;
          await client.sendMessage(chatId, message);
          return true;
        } catch (err) {
          console.error("Erreur envoi rappel abonnement:", err);
          return false;
        }
      });
    }
  });

  client.on("message", async (msg: any) => {
    const text = (msg.body ?? "").trim();
    const from = msg.from;

    // Ignorer les statuts et broadcasts : la messagerie ne sait pas y rÃ©pondre
    // (l'API interne envoyant les statuts a changÃ© dans WhatsApp Web).
    if (from === "status@broadcast" || from === "broadcast@broadcast" || from.endsWith("@newsletter")) return;

    // Notes vocales : transcription Whisper + TTS rÃ©ponse vocale
    if (isVoiceMessage(msg)) {
      console.log(`ðŸ“© Message vocal reÃ§u de ${from}`);
      await handleVoiceMessage(msg, agent, client);
      return;
    }

    console.log(`ðŸ“© Message reÃ§u de ${from}: "${text}"`);

    const autom = agent.getModuleSync<AutomatisationModule>("automatisation");
    const lower = text.toLowerCase();

    let replyText = "";

    if (lower === "rapport" || lower === "bilan") {
      const report = await autom?.generateDailyReport();
      replyText = report?.whatsappMessage ?? "📊 Rapport journalier généré.";
    } else {
      const { handleChat } = await import("./chat-handler.js");
      const tid = agent.tenantIdValue ?? "default";
      const customerName = msg._data?.notifyName || msg.pushname || "Client";
      const result = await handleChat(agent, from, text, tid, customerName);
      replyText = result.reply;
    }

    try {
      await client.sendMessage(from, replyText);
      console.log(`ðŸ“¤ RÃ©ponse envoyÃ©e Ã  ${from}`);
    } catch (err) {
      console.error("Erreur lors de l'envoi WhatsApp:", err);
    }
  });

  // Le bot doit survivre aux dÃ©connexions du navigateur WhatsApp Web
  client.on("disconnected", async (reason: string) => {
    console.warn(`âš ï¸ Connexion perdue (${reason}) - redÃ©marrage du bot...`);
    try {
      if (client.destroy) await client.destroy();
      await client.initialize();
    } catch (err) {
      console.error("Erreur de reconnexion:", err);
      setTimeout(() => process.exit(1), 5000);
    }
  });

  client.on("qr", async () => {
    console.log("âš ï¸ Nouveau QR code demandÃ© - reprenez le scan avec WhatsApp.");
  });

  await client.initialize();
}

startWhatsAppBot().catch(console.error);
