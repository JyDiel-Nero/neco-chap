/* Contenu par défaut du site NECO CHAP TOGO.
   Ce fichier sert de point de départ : tout se modifie ensuite dans l'administration (/admin)
   et le contenu publié (data/content.json du dépôt) remplace ces valeurs.
   Règle : aucune coordonnée, aucun chiffre, aucun témoignage inventé. Les champs vides sont
   masqués sur le site et signalés dans l'administration (« À compléter »). */

export const DEFAULTS = {
  site: {
    nom: 'NECO CHAP TOGO',
    nomCourt: 'Neco Chap',
    slogan: 'Simple, Rapide et surtout Propre !',
    signature: 'Ensemble, pour un Togo propre, sain et durable !',
    description: "Entreprise togolaise de pressing, nettoyage et entretien, engagée pour l'hygiène, la propreté et la protection de l'environnement.",
    logo: '',            // image du logo (facultatif) : sinon le logo dessiné + le nom sont affichés
    ogImage: '/assets/img/partage.jpg'
  },

  contact: {
    telephone: '',
    whatsapp: '',        // format international, ex. 228XXXXXXXX
    messageWhatsapp: 'Bonjour NECO CHAP TOGO, je souhaite des informations sur vos services.',
    email: '',
    quartier: '',        // ex. un quartier d'Agoè
    ville: 'Agoè, Lomé',
    pays: 'Togo',
    repere: '',          // ex. « non loin de… »
    lienCarte: '',       // lien Google Maps
    localPublic: false,  // true si un local reçoit les clients (pressing)
    zones: '',           // ex. « Agoè, Lomé et environs »
    horaires: [],        // [{ jours: 'Lundi – Vendredi', heures: '7 h 30 – 18 h' }]
    facebook: '', instagram: '', tiktok: '', youtube: '', x: ''
  },

  accueil: {
    surtitre: 'Pressing · Nettoyage · Entretien',
    titre: 'Simple, Rapide et surtout *Propre* !',
    texte: "Pressing et blanchisserie, nettoyage de locaux, entretien de maisons, de bureaux et d'espaces verts : NECO CHAP TOGO prend soin de vos lieux et de vos vêtements, et s'engage pour un Togo propre et sain.",
    image: '',
    promesses: [
      { icone: 'sparkles', titre: 'Simple', texte: 'Un message suffit : nous vous répondons et organisons tout.' },
      { icone: 'timer', titre: 'Rapide', texte: 'Des interventions planifiées avec vous, des délais annoncés et tenus.' },
      { icone: 'shield-check', titre: 'Propre', texte: 'Un travail soigné, des méthodes et des produits adaptés à chaque surface.' }
    ],
    etapes: [
      { titre: 'Vous nous contactez', texte: 'Par WhatsApp, téléphone ou formulaire : dites-nous ce dont vous avez besoin.' },
      { titre: 'Nous vous proposons', texte: 'Nous évaluons le besoin et vous envoyons une proposition claire.' },
      { titre: "C'est propre !", texte: 'Nous intervenons au moment convenu. Vous profitez de lieux et de vêtements impeccables.' }
    ],
    titrePollution: 'Comprendre la pollution pour mieux s\'en protéger',
    textePollution: "Notre mission ne s'arrête pas au nettoyage. Ces fiches simples expliquent les dangers de l'insalubrité et les gestes qui protègent votre santé et votre quartier."
  },

  apropos: {
    intro: "NECO CHAP TOGO est une entreprise togolaise spécialisée dans le pressing et la blanchisserie, le nettoyage et l'entretien des locaux, ainsi que dans divers services d'entretien et le commerce général.",
    histoire: '',        // à fournir : date de création, fondateur(s), motivation
    vision: 'Notre vision est de voir notre pays, le Togo, propre, sain et agréable à vivre.',
    mission: "Notre mission est de sensibiliser chacun d'entre nous et l'ensemble de la population à l'importance de l'hygiène, de la propreté et de la protection de l'environnement, tout en fournissant des services professionnels de nettoyage et d'entretien répondant aux normes de qualité les plus élevées.",
    valeurs: [
      { icone: 'sparkles', titre: 'Simplicité', texte: 'Des services faciles à demander, des explications claires, pas de mauvaise surprise.' },
      { icone: 'timer', titre: 'Rapidité', texte: 'Une réponse rapide et le respect des délais convenus.' },
      { icone: 'shield-check', titre: 'Propreté', texte: 'Le soin du détail, pour des lieux sains et des vêtements impeccables.' },
      { icone: 'sprout', titre: 'Engagement', texte: "Agir et sensibiliser pour l'hygiène et la protection de l'environnement." }
    ],
    equipe: [],          // [{ nom, role, photo }]
    formeJuridique: '', rccm: '', nif: ''
  },

  services: [
    {
      slug: 'pressing-blanchisserie', icone: 'shirt', visible: true,
      titre: 'Pressing & blanchisserie',
      resume: 'Lavage, détachage et repassage de vos vêtements, draps et linge de maison, rendus propres et soignés.',
      pour: 'Particuliers · Professionnels (hôtels, restaurants, cliniques…)',
      tarif: 'Selon les articles : contactez-nous',
      image: '',
      inclus: ['Lavage adapté à chaque textile', 'Détachage', 'Repassage soigné', 'Linge de maison : draps, nappes, rideaux', 'Tenues professionnelles et uniformes'],
      description: "Confiez-nous vos vêtements du quotidien comme vos tenues les plus délicates. Chaque article est trié selon sa matière et sa couleur, lavé avec le procédé qui lui convient, détaché si nécessaire puis repassé avec soin.\n\nPour les professionnels, nous pouvons organiser l'entretien régulier du linge (draps, serviettes, nappes, uniformes) selon un rythme défini ensemble."
    },
    {
      slug: 'nettoyage-locaux', icone: 'spray-can', visible: true,
      titre: 'Nettoyage & entretien des locaux',
      resume: 'Nettoyage ponctuel ou régulier de vos locaux : sols, surfaces, vitres, sanitaires.',
      pour: 'Entreprises · Commerces · Écoles · Institutions',
      tarif: 'Sur devis',
      image: '',
      inclus: ['Dépoussiérage et désinfection des surfaces', 'Lavage des sols', 'Nettoyage et désinfection des sanitaires', 'Vitres accessibles', 'Évacuation des déchets', 'Grand nettoyage après travaux ou événement'],
      description: "Des locaux propres, c'est une meilleure image auprès de vos clients et un cadre plus sain pour vos équipes. Nous intervenons ponctuellement (grand nettoyage, fin de chantier, après un événement) ou selon un contrat d'entretien régulier adapté à vos horaires.\n\nNous visitons d'abord les lieux, puis nous vous proposons un programme et un devis clairs."
    },
    {
      slug: 'entretien-bureaux-maisons', icone: 'building-2', visible: true,
      titre: 'Entretien des bureaux, maisons et espaces pro',
      resume: 'Entretien courant de votre maison ou de vos bureaux, à la fréquence qui vous convient.',
      pour: 'Particuliers · Bureaux · Espaces professionnels',
      tarif: 'Sur devis',
      image: '',
      inclus: ['Ménage courant des pièces', 'Cuisine et sanitaires', 'Sols et surfaces', 'Rangement léger', 'Fréquence à la carte : ponctuelle, hebdomadaire, mensuelle'],
      description: "Pour votre maison comme pour vos bureaux, nous assurons un entretien courant fiable, à la fréquence que vous choisissez. Vous gagnez du temps, nous nous occupons du reste.\n\nDites-nous la surface, le nombre de pièces et le rythme souhaité : nous vous répondons avec une proposition adaptée."
    },
    {
      slug: 'espaces-verts', icone: 'trees', visible: true,
      titre: 'Entretien des espaces verts',
      resume: 'Tonte, taille, désherbage et nettoyage de vos jardins, cours et abords.',
      pour: 'Particuliers · Entreprises · Résidences · Institutions',
      tarif: 'Sur devis',
      image: '',
      inclus: ['Tonte du gazon', 'Taille des haies et arbustes', 'Désherbage', 'Ramassage et évacuation des déchets verts', 'Entretien régulier ou remise en état'],
      description: "Un espace vert entretenu embellit votre cadre de vie, limite les herbes hautes où se cachent les nuisibles et rend les abords plus agréables.\n\nNous assurons l'entretien régulier de vos jardins et abords ou une remise en état complète, avec l'évacuation des déchets verts."
    },
    {
      slug: 'commerce-general', icone: 'shopping-cart', visible: true,
      titre: 'Commerce général',
      resume: 'Vente de produits et fournitures. Contactez-nous pour connaître les articles disponibles.',
      pour: 'Particuliers · Professionnels',
      tarif: 'Selon les articles',
      image: '',
      inclus: [],
      description: "NECO CHAP TOGO exerce également une activité de commerce général. Contactez-nous pour connaître les articles disponibles et leurs conditions."
    },
    {
      slug: 'sensibilisation', icone: 'hand-heart', visible: true,
      titre: "Sensibilisation à l'hygiène, à la propreté et à l'environnement",
      resume: "Des actions de sensibilisation pour les écoles, quartiers, entreprises et associations.",
      pour: 'Écoles · Quartiers · Entreprises · Associations · Collectivités',
      tarif: 'Nous contacter',
      image: '',
      inclus: ["Causeries et ateliers sur l'hygiène et la propreté", 'Gestes simples contre la pollution', 'Journées de salubrité', 'Supports adaptés au public'],
      description: "La sensibilisation est au cœur de notre mission. Nous intervenons auprès des écoles, des quartiers, des entreprises et des associations pour expliquer, avec des mots simples, pourquoi l'hygiène, la propreté et la protection de l'environnement protègent notre santé.\n\nVous souhaitez organiser une action ou devenir partenaire ? Écrivez-nous.\n\nRetrouvez aussi nos [fiches « Comprendre la pollution »](/pollution)."
    }
  ],

  fiches: [
    {
      slug: 'sachets-et-dechets-plastiques', publie: true, date: '2026-12-13', icone: 'recycle', theme: 'Déchets',
      titre: 'Sachets et déchets plastiques : un danger qui dure',
      resume: "Un sachet jeté met très longtemps à disparaître. En attendant, il bouche les caniveaux, salit les quartiers et finit dans la mer.",
      geste: "Refusez le sachet quand vous n'en avez pas besoin et jetez vos déchets plastiques dans une poubelle fermée, jamais dans le caniveau.",
      image: '',
      corps: "## Pourquoi le plastique pose problème\n\nLa plupart des plastiques ne se dégradent pas naturellement comme les épluchures ou les feuilles. Ils se cassent en morceaux de plus en plus petits, mais restent dans l'environnement pendant très longtemps.\n\n- **Dans nos rues**, les sachets s'accumulent, bouchent les caniveaux et retiennent l'eau.\n- **Dans l'eau stagnante**, les moustiques trouvent des lieux pour se reproduire.\n- **Dans la mer**, les plastiques abîment les plages et la vie marine.\n- **Brûlés**, ils dégagent une fumée dangereuse pour la santé (voir notre fiche [Brûler les ordures](/pollution/bruler-les-ordures)).\n\n## Ce que dit la loi au Togo\n\nAu Togo, la production, l'importation et la vente des sachets plastiques non biodégradables sont interdites. En mars 2026, les députés ont adopté une nouvelle loi-cadre sur l'environnement qui reprend cette interdiction et confie à l'État et aux collectivités leur élimination progressive.\n\n## Ce que chacun peut faire\n\n- Utiliser un panier ou un sac réutilisable pour les courses.\n- Refuser le sachet pour un petit achat.\n- Garder ses déchets jusqu'à trouver une poubelle.\n- Ne jamais jeter un déchet dans un caniveau.\n- En parler autour de soi, surtout aux enfants.",
      sources: [
        { titre: "Togo : les députés adoptent une nouvelle loi-cadre sur l'environnement (AllAfrica, 6 mars 2026)", url: 'https://fr.allafrica.com/stories/202603060561.html' },
        { titre: 'Interdit mais increvable, le sachet plastique fait de la résistance (republicoftogo.com, 2026)', url: 'https://www.republicoftogo.com/toutes-les-rubriques/medias/interdit-mais-increvable-le-sachet-plastique-fait-de-la-resistance' },
        { titre: 'Les interdictions relatives aux sacs en plastique (Programme des Nations unies pour l\'environnement)', url: 'https://www.unep.org/fr/actualites-et-recits/recit/les-interdictions-relatives-aux-sacs-en-plastique-peuvent-contribuer' }
      ]
    },
    {
      slug: 'caniveaux-et-eaux-stagnantes', publie: true, date: '2026-12-13', icone: 'bug', theme: 'Santé',
      titre: 'Caniveaux bouchés, eaux stagnantes : la porte ouverte au paludisme',
      resume: "Le paludisme se transmet par la piqûre de moustiques qui se reproduisent dans l'eau. Moins d'eau qui stagne, c'est moins de moustiques.",
      geste: "Une fois par semaine, videz tout ce qui retient l'eau autour de la maison : seaux, pneus, boîtes, pots de fleurs.",
      image: '',
      corps: "## Le lien entre saleté et paludisme\n\nSelon l'Organisation mondiale de la santé (OMS), le paludisme se transmet surtout par la piqûre de moustiques femelles *Anopheles* infectés. Ces moustiques pondent dans l'eau : certaines espèces préfèrent les petites eaux peu profondes, comme les flaques.\n\nQuand les caniveaux sont bouchés par les déchets, quand des récipients abandonnés se remplissent pendant la saison des pluies, l'eau stagne et les moustiques s'y multiplient.\n\n## Les gestes qui protègent\n\n- Ne rien jeter dans les caniveaux, pour que l'eau s'écoule.\n- Vider, retourner ou couvrir tout ce qui peut retenir l'eau : seaux, bidons, pneus, boîtes de conserve, pots.\n- Couvrir les réserves d'eau de la maison.\n- Garder la cour et les abords propres, sans herbes hautes ni déchets.\n- Dormir sous une moustiquaire et consulter un centre de santé en cas de fièvre.\n\n> Un quartier propre, c'est un quartier où l'eau s'écoule et où les moustiques ont moins de place.",
      sources: [
        { titre: 'Paludisme, aide-mémoire (Organisation mondiale de la santé)', url: 'https://www.who.int/fr/news-room/fact-sheets/detail/malaria' },
        { titre: 'Gestion des gîtes larvaires (OMS Afrique)', url: 'https://www.afro.who.int/sites/default/files/2017-06/larval_source_management_2-pager_fr.pdf' }
      ]
    },
    {
      slug: 'eau-et-mains-propres', publie: true, date: '2026-12-13', icone: 'droplets', theme: 'Hygiène',
      titre: "Eau et mains propres : se protéger des maladies de l'insalubrité",
      resume: "Le choléra et beaucoup de diarrhées se transmettent par l'eau et les aliments contaminés. L'hygiène est la première protection.",
      geste: "Lavez-vous les mains à l'eau et au savon avant de manger, avant de cuisiner et après être allé aux toilettes.",
      image: '',
      corps: "## Comment ces maladies se transmettent\n\nD'après l'OMS, le choléra se transmet en buvant de l'eau ou en mangeant des aliments contaminés par une bactérie. Une personne infectée peut ne présenter aucun signe et pourtant transmettre la maladie.\n\nL'OMS rappelle que la prévention repose d'abord sur trois piliers : **une eau de boisson sûre, un assainissement de base et une bonne hygiène**.\n\n## Les bons réflexes au quotidien\n\n- Se laver les mains à l'eau et au savon : avant de manger, avant de cuisiner, après les toilettes, après avoir changé un bébé.\n- Boire une eau sûre et garder l'eau de boisson dans un récipient propre et fermé.\n- Laver les fruits et légumes, bien cuire les aliments.\n- Utiliser des toilettes ou latrines propres et les entretenir.\n- Garder la cuisine et les ustensiles propres.\n\n## En cas de diarrhée importante\n\nConsultez rapidement un centre de santé, surtout pour un enfant ou une personne âgée.",
      sources: [
        { titre: 'Choléra, aide-mémoire (Organisation mondiale de la santé)', url: 'https://www.who.int/fr/news-room/fact-sheets/detail/cholera' },
        { titre: 'Choléra : hygiène (Médecins Sans Frontières, guides cliniques)', url: 'https://medicalguidelines.msf.org/fr/viewport/CHOL/francais/3-4-hygiene-23448852.html' }
      ]
    },
    {
      slug: 'bruler-les-ordures', publie: true, date: '2026-12-13', icone: 'flame', theme: 'Air',
      titre: 'Brûler les ordures : une fumée qui rend malade',
      resume: "Brûler ses déchets à l'air libre semble pratique, mais la fumée contient des polluants nocifs pour les poumons, surtout ceux des enfants.",
      geste: "Ne brûlez jamais de plastique ni d'ordures ménagères : confiez vos déchets au service de collecte.",
      image: '',
      corps: "## Ce que contient la fumée\n\nL'Organisation mondiale de la santé indique que le brûlage des déchets à l'air libre émet des polluants particulièrement nocifs pour la santé. Une exposition, de courte ou de longue durée, peut provoquer de la toux, des irritations de la peau et des maladies respiratoires.\n\nLe plastique, les pneus, les emballages et les produits chimiques sont les pires à brûler.\n\n## Qui est le plus exposé\n\n- Les enfants, dont les poumons se développent encore.\n- Les femmes enceintes et les personnes âgées.\n- Les personnes asthmatiques ou malades.\n- Les voisins, qui respirent la fumée sans l'avoir choisi.\n\n## Que faire à la place\n\n- Confier ses déchets au service de collecte du quartier.\n- Trier : les restes de cuisine et les déchets verts peuvent servir de compost.\n- Réduire les emballages et le plastique à l'achat.\n- Signaler les dépôts sauvages aux autorités locales.",
      sources: [
        { titre: 'Open waste burning: sectoral solutions for air pollution and health (OMS, 2025)', url: 'https://www.who.int/publications/i/item/B09367' },
        { titre: "Causes de la pollution de l'air (PNUE et ONU-Habitat, Journée zéro déchet)", url: 'https://www.unep.org/zerowasteday/fr/le-saviez-vous/causes-de-la-pollution-de-lair' }
      ]
    },
    {
      slug: 'produits-entretien-sans-danger', publie: true, date: '2026-12-13', icone: 'flask-conical', theme: 'Maison',
      titre: "Produits d'entretien : propres, mais sans danger",
      resume: "Nettoyer ne doit pas rendre malade. Quelques règles simples évitent les intoxications et protègent l'environnement.",
      geste: "Ne mélangez jamais l'eau de Javel avec un autre produit, et rangez tous les produits hors de portée des enfants.",
      image: '',
      corps: "## Les règles d'or\n\n- **Lire l'étiquette** et respecter les doses : plus de produit ne nettoie pas mieux.\n- **Ne jamais mélanger** l'eau de Javel avec un autre produit (détartrant, vinaigre, ammoniaque…) : le mélange peut dégager des gaz toxiques.\n- **Aérer** la pièce pendant et après le nettoyage.\n- **Porter des gants** pour les produits forts.\n- **Garder les produits dans leur emballage d'origine**, jamais dans une bouteille de boisson.\n- **Ranger hors de portée des enfants**, en hauteur ou dans un placard fermé.\n\n## Et pour l'environnement\n\n- Utiliser la juste dose limite ce qui part dans les eaux usées.\n- Ne pas vider de restes de produits dans la nature ou dans les caniveaux.\n- Préférer, quand c'est possible, des produits simples et moins agressifs.\n\nChez NECO CHAP TOGO, nous choisissons nos produits et nos dosages selon chaque surface : c'est aussi cela, un travail propre.",
      sources: []
    },
    {
      slug: 'arbres-et-espaces-verts', publie: true, date: '2026-12-13', icone: 'trees', theme: 'Environnement',
      titre: 'Arbres et espaces verts : des alliés pour la santé en ville',
      resume: "Les arbres et les espaces verts rafraîchissent la ville, absorbent l'eau de pluie et rendent le cadre de vie plus agréable.",
      geste: "Plantez et entretenez un arbre ou quelques plantes devant chez vous, et ne jetez rien dans les espaces verts.",
      image: '',
      corps: "## Ce que la verdure apporte\n\nLes travaux de santé publique sur le verdissement des villes montrent que la végétation apporte de nombreux bienfaits :\n\n- **de l'ombre et de la fraîcheur**, précieuses pendant les fortes chaleurs ;\n- **un sol qui absorbe mieux l'eau de pluie**, ce qui limite le ruissellement ;\n- **un cadre de vie plus agréable**, propice à la détente et à l'activité physique.\n\n## Un espace vert doit être entretenu\n\nUn terrain laissé à l'abandon, envahi d'herbes hautes et de déchets, attire les nuisibles et devient un dépôt d'ordures. L'entretien régulier (tonte, taille, ramassage) fait toute la différence.\n\n## Ce que chacun peut faire\n\n- Planter et arroser un arbre ou quelques plantes.\n- Ne pas jeter de déchets dans les jardins et sur les terrains.\n- Participer aux journées de salubrité du quartier.",
      sources: [
        { titre: 'Verdir les villes pour la santé de la population (Institut national de santé publique du Québec)', url: 'https://www.inspq.qc.ca/publications/2265' }
      ]
    },
    {
      slug: 'gestes-simples', publie: true, date: '2026-12-13', icone: 'lightbulb', theme: 'Gestes',
      titre: '10 gestes simples pour un quartier propre et sain',
      resume: "Le récapitulatif à garder et à partager : dix gestes faciles qui protègent la santé de tous.",
      geste: 'Partagez cette page à vos proches : chaque geste compte.',
      image: '',
      corps: "1. **Jeter ses déchets dans une poubelle fermée**, jamais dans la rue ni dans le caniveau.\n2. **Refuser le sachet plastique** inutile et utiliser un sac réutilisable.\n3. **Ne jamais brûler** de plastique ni d'ordures.\n4. **Vider chaque semaine** les récipients qui retiennent l'eau.\n5. **Couvrir les réserves d'eau** de la maison.\n6. **Se laver les mains** à l'eau et au savon, plusieurs fois par jour.\n7. **Garder la cuisine et les toilettes propres.**\n8. **Ne jamais mélanger** l'eau de Javel avec un autre produit.\n9. **Entretenir les abords** de la maison : pas d'herbes hautes ni de dépôts.\n10. **Montrer l'exemple aux enfants** et en parler autour de soi.\n\nPour aller plus loin, lisez nos autres fiches ci-dessous.",
      sources: []
    }
  ],

  actions: [
    {
      slug: 'exemple-action', publie: false, date: '2026-12-13', lieu: 'Agoè',
      titre: 'Exemple : journée de sensibilisation (à remplacer)',
      resume: "Ceci est un exemple non publié. Remplacez-le par une vraie action, avec des photos, puis cochez « Publié ».",
      image: '', photos: [],
      corps: "Racontez ici l'action : le lieu, le public, ce qui a été fait, ce que les participants ont appris."
    }
  ],

  pages: {
    mentions: "## Éditeur du site\n\nNECO CHAP TOGO\n\nForme juridique, numéro RCCM et NIF : *à compléter*.\n\nAdresse : Agoè, Lomé, Togo.\n\n## Hébergement\n\nCe site est hébergé par Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis.\n\n## Propriété\n\nLes textes, logos et images de ce site appartiennent à NECO CHAP TOGO, sauf mention contraire. Les icônes proviennent de Lucide (licence ISC) et Simple Icons (CC0).",
    confidentialite: "## Données collectées\n\nLorsque vous envoyez une demande par le formulaire de contact, nous recevons les informations que vous saisissez : nom, téléphone, e-mail (facultatif), lieu, service souhaité et message.\n\n## Utilisation\n\nCes informations servent uniquement à répondre à votre demande et à préparer un devis. Elles ne sont ni vendues ni cédées à des tiers.\n\n## Conservation\n\nLes demandes sont conservées le temps nécessaire au suivi de la relation commerciale, puis supprimées.\n\n## Vos droits\n\nConformément à la loi togolaise relative à la protection des données à caractère personnel, vous pouvez demander l'accès à vos données, leur correction ou leur suppression en nous contactant.\n\n## Mesure d'audience\n\nCe site n'utilise pas de cookies publicitaires."
  },

  seo: {
    titre: 'NECO CHAP TOGO — Pressing, nettoyage et entretien à Agoè, Lomé',
    description: "Pressing et blanchisserie, nettoyage de locaux, entretien de maisons, bureaux et espaces verts à Agoè, Lomé. Sensibilisation à l'hygiène et à la protection de l'environnement."
  }
};
