import React from 'react';

const MentionsLegales = () => {
  return (
    <div className="container" style={{ padding: '40px 20px' }}>
      <h1>Mentions Légales</h1>
      <p>Conformément aux dispositions de la loi ivoirienne relative au commerce électronique, voici les informations légales concernant notre site.</p>
      <h2>Éditeur du site</h2>
      <p>[Insérer ici le Nom du Dermatologue / Société]</p>
      <p>[Adresse complète en Côte d'Ivoire]</p>
      <p>Contact : [Numéro WhatsApp]</p>
      <p>Email : [Adresse Email]</p>
      <h2>Hébergement</h2>
      <p>Le site est hébergé par [Nom de l'hébergeur, ex: Vercel/Netlify].</p>
    </div>
  );
};

export default MentionsLegales;
