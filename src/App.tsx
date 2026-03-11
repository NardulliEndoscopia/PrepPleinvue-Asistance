import { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';

// ─── Types ───────────────────────────────────────────────────────────────────
type Language = 'es' | 'en' | 'fr' | 'de' | 'it' | 'pt' | 'ru' | 'uk' | 'zh' | 'sv' | 'ar' | 'no' | 'nl' | 'fi';

interface Screen {
  title: string;
  description: string;
  icon: string;
  color: string;
}

interface Translation {
  langName: string;
  flag: string;
  dir: 'ltr' | 'rtl';
  appTitle: string;
  appSubtitle: string;
  doctorLabel: string;
  startBtn: string;
  nextBtn: string;
  prevBtn: string;
  audioBtn: string;
  audioStop: string;
  audioLoading: string;
  stepOf: (current: number, total: number) => string;
  screens: Screen[];
  narrative: string[];
}

// ─── Language Config ──────────────────────────────────────────────────────────
const LANGUAGES: Record<Language, { name: string; flag: string; dir: 'ltr' | 'rtl' }> = {
  es: { name: 'Español', flag: '🇪🇸', dir: 'ltr' },
  en: { name: 'English', flag: '🇬🇧', dir: 'ltr' },
  fr: { name: 'Français', flag: '🇫🇷', dir: 'ltr' },
  de: { name: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
  it: { name: 'Italiano', flag: '🇮🇹', dir: 'ltr' },
  pt: { name: 'Português', flag: '🇵🇹', dir: 'ltr' },
  ru: { name: 'Русский', flag: '🇷🇺', dir: 'ltr' },
  uk: { name: 'Українська', flag: '🇺🇦', dir: 'ltr' },
  zh: { name: '中文', flag: '🇨🇳', dir: 'ltr' },
  sv: { name: 'Svenska', flag: '🇸🇪', dir: 'ltr' },
  ar: { name: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  no: { name: 'Norsk', flag: '🇳🇴', dir: 'ltr' },
  nl: { name: 'Nederlands', flag: '🇳🇱', dir: 'ltr' },
  fi: { name: 'Suomi', flag: '🇫🇮', dir: 'ltr' },
};

// ─── Screen Icons & Colors ───────────────────────────────────────────────────
const SCREEN_META = [
  { icon: '🥗', color: '#2db5a0' },   // 0 - Diet no fiber
  { icon: '📋', color: '#1a7a6e' },   // 1 - General overview
  { icon: '🥗', color: '#2db5a0' },   // 2 - Diet no fiber repeat
  { icon: '🥤', color: '#4db8a8' },   // 3 - Liquid diet
  { icon: '💊', color: '#c9974a' },   // 4 - Pleinvue box
  { icon: '🌅', color: '#e8a84a' },   // 5 - 1st dose
  { icon: '⚕️', color: '#1a7a6e' },   // 6 - Medication
  { icon: '🌙', color: '#2d6fad' },   // 7 - 2nd dose
  { icon: '⚠️', color: '#d97706' },   // 8 - Important
  { icon: '🏥', color: '#0d4f4a' },   // 9 - Day of procedure
  { icon: '👨‍⚕️', color: '#1a7a6e' },  // 10 - Doctor
];

// ─── Translations ─────────────────────────────────────────────────────────────
const TRANSLATIONS: Record<Language, Translation> = {
  es: {
    langName: 'Español', flag: '🇪🇸', dir: 'ltr',
    appTitle: 'Preparación para Colonoscopia',
    appSubtitle: 'Guía paso a paso',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Comenzar',
    nextBtn: 'Siguiente',
    prevBtn: 'Anterior',
    audioBtn: 'Escuchar',
    audioStop: 'Detener',
    audioLoading: 'Cargando...',
    stepOf: (c, t) => `Paso ${c} de ${t}`,
    screens: [
      {
        title: 'Dieta sin Fibra',
        description: '3 días antes de la colonoscopia debe seguir una dieta sin fibra:\n• Pan blanco, arroz blanco, pasta\n• Carnes: pollo, pavo, ternera, cerdo (sin embutidos)\n• Pescado y marisco\n• Huevos\n• Lácteos (leche, yogur sin frutas, queso)\n• Zumos sin pulpa\n• Agua, infusiones, café, té\n\n❌ Evitar: verduras, frutas, legumbres, frutos secos, cereales integrales',
        icon: '🥗', color: '#2db5a0',
      },
      {
        title: 'Preparación General',
        description: 'Resumen de la preparación completa:\n\n📅 3 días antes: Dieta sin fibra\n📅 1 día antes: Solo líquidos claros + tomar Pleinvue®\n📅 Día de la colonoscopia: En ayunas, acudir al centro\n\nSiga estrictamente las instrucciones para garantizar una colonoscopia exitosa.',
        icon: '📋', color: '#1a7a6e',
      },
      {
        title: 'Dieta sin Fibra',
        description: 'Recuerde que durante los 3 días previos debe evitar completamente:\n\n❌ Verduras y ensaladas\n❌ Frutas (incluyendo zumos con pulpa)\n❌ Legumbres (lentejas, garbanzos, judías)\n❌ Frutos secos\n❌ Pan integral o cereales\n❌ Arroz integral\n\n✅ Si tiene dudas sobre algún alimento, mejor evítelo.',
        icon: '🥗', color: '#2db5a0',
      },
      {
        title: 'Dieta de Líquidos Claros',
        description: 'El día previo a la colonoscopia solo puede tomar líquidos claros:\n\n✅ Permitido:\n• Agua\n• Caldo de pollo o verduras (sin sólidos)\n• Infusiones, té o café (sin leche)\n• Gelatinas transparentes\n• Zumos sin pulpa (no rojos ni morados)\n• Bebidas isotónicas (no rojas/moradas)\n\n❌ Prohibido:\n• Leche y lácteos\n• Alcohol\n• Líquidos rojos o morados',
        icon: '🥤', color: '#4db8a8',
      },
      {
        title: 'Pleinvue® — Su Preparación',
        description: 'Pleinvue® es la solución de limpieza intestinal prescrita.\n\n📦 Contenido del kit:\n• 2 sobres de polvo (dosis A y dosis B)\n• Instrucciones de preparación\n\n🧪 Preparación de cada dosis:\n1. Disuelva el contenido de 1 sobre en 500 ml de agua\n2. Agite bien hasta disolver completamente\n3. Beba 250 ml cada 15 minutos (total: 500 ml por dosis)\n\n⚠️ No tomar con el estómago lleno',
        icon: '💊', color: '#c9974a',
      },
      {
        title: '1ª Dosis de Pleinvue®',
        description: '📅 La tarde-noche anterior a la colonoscopia:\n\n🕔 Entre las 17:00 y las 20:00 horas:\n1. Prepare la solución con el primer sobre\n2. Beba 250 ml cada 15 minutos\n3. Beba abundante agua tras terminar\n\n💡 Consejos:\n• Puede añadir zumo de limón para mejorar el sabor\n• Beba fría para que sea más fácil\n• Permanezca cerca de un baño\n• El efecto laxante comenzará en 30–60 minutos',
        icon: '🌅', color: '#e8a84a',
      },
      {
        title: 'Medicación',
        description: '• Suspender Aspirina u otros inhibidores de la agregación plaquetaria como Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® entre 3 y 8 días antes del examen – consulte con su médico si tiene dudas al respecto.\n• En caso de tomar Sintrom® u otro anticoagulante (Xarelto®, Pradaxa®…) debe consultar con su médico para valorar su suspensión o sustitución.\n• En caso de padecer patología cardíaca: Traiga el electrocardiograma, ecocardiograma y las indicaciones de su cardiólogo. AVISAR SI SE REQUIERE PROFILAXIS ANTIBIÓTICA.\n• Hierro oral, suspender 7 días antes de la colonoscopia.\n• NO es necesario suspender otros medicamentos – tomar hasta 12 horas antes de la prueba.',
        icon: '⚕️', color: '#1a7a6e',
      },
      {
        title: '2ª Dosis de Pleinvue®',
        description: '📅 La mañana de la colonoscopia:\n\n🕔 Al menos 4 horas antes de la prueba:\n1. Prepare la solución con el segundo sobre\n2. Beba 250 ml cada 15 minutos\n3. Termine de beberlo como mínimo 2 horas antes de la colonoscopia\n\n⚠️ Muy importante:\n• No coma nada después de terminar la segunda dosis\n• Solo puede beber agua hasta 2 horas antes del procedimiento\n• Acuda limpio y en ayunas al centro médico',
        icon: '🌙', color: '#2d6fad',
      },
      {
        title: 'Importante',
        description: '• No beba alcohol, leche, o nada de color rojo o morado (por ejemplo, zumo de frutos rojos) u otras bebidas que contengan pulpa.\n• No coma mientras toma Pleinvue® y hasta después del procedimiento clínico.\n• No podrá conducir el día de la colonoscopia ni manejar maquinaria peligrosa.\n• TRAER LOS CONSENTIMIENTOS DE COLONOSCOPIA Y SEDACIÓN FIRMADOS.\n• Acuda acompañado a la exploración con alguien que pueda conducir o auxiliarle en su regreso a casa.\n• Existe la posibilidad de que, en caso de realizar intervenciones terapéuticas, como extracción de pólipos, sea necesario que cancele sus compromisos el día siguiente, o podría necesitar quedarse en vigilancia durante 24 horas (esta situación es raramente necesaria).',
        icon: '⚠️', color: '#d97706',
      },
      {
        title: 'El Día de la Colonoscopia',
        description: '📋 Lista de verificación para el día del procedimiento:\n\n✅ Acudir en ayunas (sin comer ni beber desde 2h antes)\n✅ Traer DNI o documento de identidad\n✅ Traer consentimientos firmados\n✅ Venir acompañado (NO podrá conducir)\n✅ Traer informes médicos previos si los tiene\n✅ Traer lista de medicamentos actuales\n✅ Ropa cómoda y holgada\n\n⏱️ Duración aproximada: 30-60 minutos\n🏥 Tiempo total en el centro: 2-3 horas',
        icon: '🏥', color: '#0d4f4a',
      },
      {
        title: 'Dr. Nardulli',
        description: '👨‍⚕️ Su médico está disponible para cualquier consulta.\n\nSi tiene dudas sobre la preparación o necesita aclaraciones:\n\n📞 Contacte con la clínica antes del procedimiento\n\n✅ Ha completado toda la información de preparación.\n\nRecuerde:\n• Seguir la dieta indicada\n• Tomar Pleinvue® según las instrucciones\n• Acudir acompañado el día de la prueba\n• Traer los documentos solicitados\n\n¡Buena suerte con su colonoscopia!',
        icon: '👨‍⚕️', color: '#1a7a6e',
      },
    ],
    narrative: [
      'Tres días antes de la colonoscopia debe seguir una dieta sin fibra. Puede comer pan blanco, arroz blanco, pasta, carnes como pollo, ternera o cerdo, pescado, huevos y lácteos. Debe evitar completamente verduras, frutas, legumbres, frutos secos y cereales integrales.',
      'El resumen de su preparación es el siguiente. Tres días antes: dieta sin fibra. El día anterior: solo líquidos claros y tomar Pleinvue. El día de la colonoscopia: acuda en ayunas al centro médico.',
      'Recuerde que durante los tres días previos debe evitar completamente las verduras, ensaladas, frutas, zumos con pulpa, legumbres, frutos secos, pan integral y cereales. Si tiene dudas sobre algún alimento, es mejor evitarlo.',
      'El día previo a la colonoscopia solo puede tomar líquidos claros: agua, caldo sin sólidos, infusiones, té o café sin leche, gelatinas transparentes y zumos sin pulpa que no sean rojos ni morados. Están prohibidos la leche, el alcohol y los líquidos de color rojo o morado.',
      'Pleinvue es la solución de limpieza intestinal prescrita. Contiene dos sobres. Para preparar cada dosis, disuelva el contenido de un sobre en quinientos mililitros de agua, agite bien y beba doscientos cincuenta mililitros cada quince minutos. No tome Pleinvue con el estómago lleno.',
      'La tarde o noche anterior a la colonoscopia, entre las diecisiete y las veinte horas, prepare la solución con el primer sobre y bébala lentamente. Puede añadir zumo de limón para mejorar el sabor. Bébala fría. El efecto laxante comenzará en treinta a sesenta minutos. Permanezca cerca de un baño.',
      'Medicación. Debe suspender Aspirina u otros inhibidores de la agregación plaquetaria como Adiro, Iscover, Disgren, Tiklid o Plavix entre 3 y 8 días antes del examen. Consulte con su médico si tiene dudas. En caso de tomar Sintrom u otro anticoagulante como Xarelto o Pradaxa, debe consultar con su médico para valorar su suspensión o sustitución. En caso de padecer patología cardíaca, traiga el electrocardiograma, ecocardiograma y las indicaciones de su cardiólogo. Avise si se requiere profilaxis antibiótica. El hierro oral debe suspenderse 7 días antes de la colonoscopia. No es necesario suspender otros medicamentos, puede tomarlos hasta 12 horas antes de la prueba.',
      'La mañana de la colonoscopia, al menos cuatro horas antes de la prueba, prepare la solución con el segundo sobre y bébala. Termine de beberla como mínimo dos horas antes del procedimiento. No coma nada después de terminar la segunda dosis. Solo puede beber agua hasta dos horas antes.',
      'Importante. No beba alcohol, leche, o nada de color rojo o morado, como zumo de frutos rojos, u otras bebidas que contengan pulpa. No coma mientras toma Pleinvue y hasta después del procedimiento clínico. No podrá conducir el día de la colonoscopia ni manejar maquinaria peligrosa. Recuerde traer los consentimientos de colonoscopia y sedación firmados. Acuda acompañado a la exploración con alguien que pueda conducir o auxiliarle en su regreso a casa.',
      'El día de la colonoscopia, acuda en ayunas, traiga su documento de identidad y los consentimientos firmados, y venga acompañado ya que no podrá conducir. Traiga también informes médicos previos y su lista de medicamentos. La duración aproximada del procedimiento es de treinta a sesenta minutos, y el tiempo total en el centro será de dos a tres horas.',
      'Ha completado toda la información de preparación. Recuerde seguir la dieta indicada, tomar Pleinvue según las instrucciones, acudir acompañado el día de la prueba y traer los documentos solicitados. El doctor Nardulli y su equipo están a su disposición. ¡Buena suerte con su colonoscopia!',
    ],
  },
  en: {
    langName: 'English', flag: '🇬🇧', dir: 'ltr',
    appTitle: 'Colonoscopy Preparation',
    appSubtitle: 'Step-by-step guide',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Start',
    nextBtn: 'Next',
    prevBtn: 'Previous',
    audioBtn: 'Listen',
    audioStop: 'Stop',
    audioLoading: 'Loading...',
    stepOf: (c, t) => `Step ${c} of ${t}`,
    screens: [
      { title: 'Low-Fiber Diet', description: '3 days before the colonoscopy follow a low-fiber diet:\n• White bread, white rice, pasta\n• Meats: chicken, turkey, veal, pork\n• Fish and seafood\n• Eggs\n• Dairy (milk, plain yogurt, cheese)\n• Juices without pulp\n• Water, herbal teas, coffee, tea\n\n❌ Avoid: vegetables, fruits, legumes, nuts, whole grains', icon: '🥗', color: '#2db5a0' },
      { title: 'General Preparation', description: 'Summary of complete preparation:\n\n📅 3 days before: Low-fiber diet\n📅 Day before: Clear liquids only + take Pleinvue®\n📅 Day of colonoscopy: Fasting, go to the clinic\n\nFollow all instructions strictly for a successful colonoscopy.', icon: '📋', color: '#1a7a6e' },
      { title: 'Low-Fiber Diet', description: 'During the 3 days before, completely avoid:\n\n❌ Vegetables and salads\n❌ Fruits (including juices with pulp)\n❌ Legumes (lentils, chickpeas, beans)\n❌ Nuts and seeds\n❌ Wholegrain bread or cereals\n❌ Brown rice\n\n✅ If unsure about a food, avoid it.', icon: '🥗', color: '#2db5a0' },
      { title: 'Clear Liquid Diet', description: 'The day before the colonoscopy only clear liquids:\n\n✅ Allowed:\n• Water\n• Chicken or vegetable broth (no solids)\n• Herbal teas, tea or coffee (no milk)\n• Clear gelatin\n• Juice without pulp (not red or purple)\n• Sports drinks (not red/purple)\n\n❌ Forbidden:\n• Milk and dairy\n• Alcohol\n• Red or purple liquids', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Your Prep', description: 'Pleinvue® is the prescribed bowel cleansing solution.\n\n📦 Kit contents:\n• 2 powder sachets (doses A and B)\n• Preparation instructions\n\n🧪 Preparing each dose:\n1. Dissolve 1 sachet in 500 ml of water\n2. Stir well until completely dissolved\n3. Drink 250 ml every 15 minutes (total: 500 ml per dose)\n\n⚠️ Do not take on a full stomach', icon: '💊', color: '#c9974a' },
      { title: '1st Dose of Pleinvue®', description: '📅 The afternoon/evening before colonoscopy:\n\n🕔 Between 5:00 PM and 8:00 PM:\n1. Prepare the solution with the first sachet\n2. Drink 250 ml every 15 minutes\n3. Drink plenty of water afterwards\n\n💡 Tips:\n• Add lemon juice to improve taste\n• Drink cold for easier intake\n• Stay near a bathroom\n• Laxative effect begins in 30–60 minutes', icon: '🌅', color: '#e8a84a' },
      { title: 'Medication', description: '• Suspend Aspirin or other platelet aggregation inhibitors like Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® 3 to 8 days before the exam – consult your doctor if in doubt.\n• If taking Sintrom® or another anticoagulant (Xarelto®, Pradaxa®...), consult your doctor to assess its suspension or substitution.\n• If you have heart disease: Bring your electrocardiogram, echocardiogram, and your cardiologist\'s instructions. NOTIFY IF ANTIBIOTIC PROPHYLAXIS IS REQUIRED.\n• Oral iron, suspend 7 days before the colonoscopy.\n• It is NOT necessary to suspend other medications – take up to 12 hours before the test.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2nd Dose of Pleinvue®', description: '📅 The morning of the colonoscopy:\n\n🕔 At least 4 hours before the procedure:\n1. Prepare the solution with the second sachet\n2. Drink 250 ml every 15 minutes\n3. Finish drinking at least 2 hours before colonoscopy\n\n⚠️ Very important:\n• Do not eat anything after finishing the second dose\n• Only water until 2 hours before procedure\n• Arrive clean and fasting', icon: '🌙', color: '#2d6fad' },
      { title: 'Important', description: '• Do not drink alcohol, milk, or anything red or purple (e.g., berry juice) or other drinks containing pulp.\n• Do not eat while taking Pleinvue® and until after the clinical procedure.\n• You will not be able to drive on the day of the colonoscopy or operate dangerous machinery.\n• BRING THE SIGNED COLONOSCOPY AND SEDATION CONSENTS.\n• Come accompanied to the examination by someone who can drive or assist you on your return home.\n• There is a possibility that, in case of therapeutic interventions, such as polyp removal, you may need to cancel your commitments the next day, or you might need to stay under observation for 24 hours (this situation is rarely necessary).', icon: '⚠️', color: '#d97706' },
      { title: 'Day of the Colonoscopy', description: '📋 Checklist for the day of the procedure:\n\n✅ Arrive fasting (nothing to eat/drink 2h before)\n✅ Bring ID\n✅ Bring signed consent forms\n✅ Come accompanied (you CANNOT drive)\n✅ Bring any previous medical reports\n✅ Bring list of current medications\n✅ Wear comfortable, loose clothing\n\n⏱️ Approximate duration: 30–60 minutes\n🏥 Total time at the centre: 2–3 hours', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Your doctor is available for any questions.\n\nIf you have doubts about the preparation:\n\n📞 Contact the clinic before the procedure\n\n✅ You have completed all preparation information.\n\nRemember:\n• Follow the indicated diet\n• Take Pleinvue® as instructed\n• Come accompanied on the day of the procedure\n• Bring the requested documents\n\nGood luck with your colonoscopy!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Three days before your colonoscopy, follow a low-fiber diet. You can eat white bread, white rice, pasta, meats such as chicken, beef or pork, fish, eggs, and dairy. You must completely avoid vegetables, fruits, legumes, nuts, and whole grains.',
      'Here is a summary of your preparation. Three days before: low-fiber diet. The day before: clear liquids only and take Pleinvue. On the day of the colonoscopy: arrive fasting at the medical centre.',
      'Remember that during the three days before, you must completely avoid vegetables, salads, fruits, juices with pulp, legumes, nuts, wholegrain bread, and cereals. If you are unsure about any food, it is better to avoid it.',
      'The day before your colonoscopy you may only have clear liquids: water, broth without solids, herbal teas, tea or coffee without milk, clear gelatin, and juices without pulp that are not red or purple. Milk, alcohol, and red or purple liquids are forbidden.',
      'Pleinvue is the prescribed bowel cleansing solution. It contains two sachets. To prepare each dose, dissolve one sachet in five hundred millilitres of water, stir well, and drink two hundred and fifty millilitres every fifteen minutes. Do not take Pleinvue on a full stomach.',
      'The afternoon or evening before your colonoscopy, between five and eight PM, prepare the solution with the first sachet and drink it slowly. You may add lemon juice to improve the taste. Drink it cold. The laxative effect will begin in thirty to sixty minutes. Stay near a bathroom.',
      'Medication. You must suspend Aspirin or other platelet aggregation inhibitors like Adiro, Iscover, Disgren, Tiklid, or Plavix between 3 and 8 days before the exam. Consult your doctor if you have doubts. If you take Sintrom or another anticoagulant like Xarelto or Pradaxa, you must consult your doctor to assess its suspension or substitution. If you have heart disease, bring your electrocardiogram, echocardiogram, and your cardiologist\'s instructions. Notify if antibiotic prophylaxis is required. Oral iron must be suspended 7 days before the colonoscopy. It is not necessary to suspend other medications, you can take them up to 12 hours before the test.',
      'On the morning of your colonoscopy, at least four hours before the procedure, prepare the solution with the second sachet and drink it. Finish drinking it at least two hours before the procedure. Do not eat anything after finishing the second dose. You may only drink water until two hours before.',
      'Important. Do not drink alcohol, milk, or anything red or purple, such as berry juice, or other drinks containing pulp. Do not eat while taking Pleinvue and until after the clinical procedure. You will not be able to drive on the day of the colonoscopy or operate dangerous machinery. Remember to bring the signed colonoscopy and sedation consents. Come accompanied to the examination by someone who can drive or assist you on your return home.',
      'On the day of the colonoscopy, arrive fasting, bring your ID and signed consent forms, and come accompanied as you will not be able to drive. Also bring any previous medical reports and your list of medications. The procedure takes approximately thirty to sixty minutes, and the total time at the centre will be two to three hours.',
      'You have completed all the preparation information. Remember to follow the indicated diet, take Pleinvue as instructed, come accompanied on the day of the procedure, and bring the requested documents. Doctor Nardulli and his team are at your disposal. Good luck with your colonoscopy!',
    ],
  },
  fr: {
    langName: 'Français', flag: '🇫🇷', dir: 'ltr',
    appTitle: 'Préparation à la Coloscopie',
    appSubtitle: 'Guide étape par étape',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Commencer',
    nextBtn: 'Suivant',
    prevBtn: 'Précédent',
    audioBtn: 'Écouter',
    audioStop: 'Arrêter',
    audioLoading: 'Chargement...',
    stepOf: (c, t) => `Étape ${c} sur ${t}`,
    screens: [
      { title: 'Régime sans Fibres', description: '3 jours avant la coloscopie, suivez un régime sans fibres :\n• Pain blanc, riz blanc, pâtes\n• Viandes : poulet, dinde, veau, porc\n• Poisson et fruits de mer\n• Œufs\n• Produits laitiers (lait, yaourt nature, fromage)\n• Jus sans pulpe\n• Eau, tisanes, café, thé\n\n❌ Éviter : légumes, fruits, légumineuses, noix, céréales complètes', icon: '🥗', color: '#2db5a0' },
      { title: 'Préparation Générale', description: 'Résumé de la préparation complète :\n\n📅 3 jours avant : Régime sans fibres\n📅 La veille : Liquides clairs uniquement + prendre Pleinvue®\n📅 Jour de la coloscopie : À jeun, aller au centre\n\nSuivez strictement les instructions pour une coloscopie réussie.', icon: '📋', color: '#1a7a6e' },
      { title: 'Régime sans Fibres', description: 'Pendant les 3 jours précédents, évitez complètement :\n\n❌ Légumes et salades\n❌ Fruits (y compris les jus avec pulpe)\n❌ Légumineuses (lentilles, pois chiches, haricots)\n❌ Fruits secs\n❌ Pain complet ou céréales\n❌ Riz complet\n\n✅ En cas de doute sur un aliment, évitez-le.', icon: '🥗', color: '#2db5a0' },
      { title: 'Régime Liquides Clairs', description: 'La veille de la coloscopie, uniquement des liquides clairs :\n\n✅ Autorisé :\n• Eau\n• Bouillon de poulet ou légumes (sans solides)\n• Tisanes, thé ou café (sans lait)\n• Gélatines transparentes\n• Jus sans pulpe (pas rouge ni violet)\n\n❌ Interdit :\n• Lait et produits laitiers\n• Alcool\n• Liquides rouges ou violets', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Votre Préparation', description: 'Pleinvue® est la solution de nettoyage intestinal prescrite.\n\n📦 Contenu du kit :\n• 2 sachets de poudre (doses A et B)\n\n🧪 Préparation de chaque dose :\n1. Dissoudre 1 sachet dans 500 ml d\'eau\n2. Bien agiter jusqu\'à dissolution complète\n3. Boire 250 ml toutes les 15 minutes\n\n⚠️ Ne pas prendre le ventre plein', icon: '💊', color: '#c9974a' },
      { title: '1ère Dose de Pleinvue®', description: '📅 L\'après-midi/soirée avant la coloscopie :\n\n🕔 Entre 17h00 et 20h00 :\n1. Préparer la solution avec le premier sachet\n2. Boire 250 ml toutes les 15 minutes\n3. Boire beaucoup d\'eau ensuite\n\n💡 Conseils :\n• Ajouter du jus de citron pour améliorer le goût\n• Boire froid pour faciliter la prise\n• Rester près des toilettes\n• Effet laxatif en 30–60 minutes', icon: '🌅', color: '#e8a84a' },
      { title: 'Médicaments', description: '• Suspendre l\'Aspirine ou autres inhibiteurs de l\'agrégation plaquettaire comme Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® 3 à 8 jours avant l\'examen – consultez votre médecin en cas de doute.\n• Si vous prenez du Sintrom® ou un autre anticoagulant (Xarelto®, Pradaxa®...), consultez votre médecin pour évaluer sa suspension ou son remplacement.\n• En cas de maladie cardiaque : Apportez votre électrocardiogramme, échocardiogramme et les instructions de votre cardiologue. PRÉVENIR SI UNE PROPHYLAXIE ANTIBIOTIQUE EST REQUISE.\n• Fer oral, suspendre 7 jours avant la coloscopie.\n• Il n\'est PAS nécessaire de suspendre d\'autres médicaments – prendre jusqu\'à 12 heures avant le test.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2ème Dose de Pleinvue®', description: '📅 Le matin de la coloscopie :\n\n🕔 Au moins 4 heures avant la procédure :\n1. Préparer la solution avec le deuxième sachet\n2. Boire 250 ml toutes les 15 minutes\n3. Terminer de boire au moins 2 heures avant\n\n⚠️ Très important :\n• Ne rien manger après la deuxième dose\n• Eau seulement jusqu\'à 2 heures avant\n• Arriver propre et à jeun', icon: '🌙', color: '#2d6fad' },
      { title: 'Important', description: '• Ne buvez pas d\'alcool, de lait, ou quoi que ce soit de rouge ou violet (par exemple, jus de fruits rouges) ou d\'autres boissons contenant de la pulpe.\n• Ne mangez pas pendant la prise de Pleinvue® et jusqu\'après la procédure clinique.\n• Vous ne pourrez pas conduire le jour de la coloscopie ni utiliser de machines dangereuses.\n• APPORTER LES CONSENTEMENTS DE COLOSCOPIE ET DE SÉDATION SIGNÉS.\n• Venez accompagné à l\'examen par quelqu\'un qui peut conduire ou vous aider à rentrer chez vous.\n• Il est possible que, en cas d\'interventions thérapeutiques, comme l\'ablation de polypes, vous deviez annuler vos engagements le lendemain, ou vous pourriez avoir besoin de rester en observation pendant 24 heures (cette situation est rarement nécessaire).', icon: '⚠️', color: '#d97706' },
      { title: 'Jour de la Coloscopie', description: '📋 Liste de contrôle pour le jour de la procédure :\n\n✅ Arriver à jeun (rien à manger/boire 2h avant)\n✅ Apporter une pièce d\'identité\n✅ Apporter les consentements signés\n✅ Venir accompagné (vous NE pouvez PAS conduire)\n✅ Apporter les rapports médicaux précédents\n✅ Apporter la liste des médicaments actuels\n✅ Vêtements confortables et amples\n\n⏱️ Durée approximative : 30–60 minutes\n🏥 Temps total au centre : 2–3 heures', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Votre médecin est disponible pour toute question.\n\nSi vous avez des doutes sur la préparation :\n\n📞 Contactez la clinique avant la procédure\n\n✅ Vous avez complété toutes les informations de préparation.\n\nN\'oubliez pas :\n• Suivre le régime indiqué\n• Prendre Pleinvue® selon les instructions\n• Venir accompagné le jour de la procédure\n• Apporter les documents demandés\n\nBonne chance pour votre coloscopie !', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Trois jours avant votre coloscopie, suivez un régime sans fibres. Vous pouvez manger du pain blanc, du riz blanc, des pâtes, des viandes comme le poulet ou le bœuf, du poisson, des œufs et des produits laitiers. Évitez complètement les légumes, fruits, légumineuses, noix et céréales complètes.',
      'Voici le résumé de votre préparation. Trois jours avant : régime sans fibres. La veille : liquides clairs uniquement et Pleinvue. Le jour J : arrivez à jeun au centre médical.',
      'Rappelez-vous que les trois jours précédant l\'examen, vous devez éviter complètement les légumes, les fruits, les jus avec pulpe, les légumineuses, les fruits secs, le pain complet et les céréales. En cas de doute sur un aliment, mieux vaut l\'éviter.',
      'La veille de la coloscopie, vous ne pouvez consommer que des liquides clairs : eau, bouillon sans solides, tisanes, thé ou café sans lait, gélatines transparentes et jus sans pulpe non rouges ni violets. Le lait, l\'alcool et les liquides rouges ou violets sont interdits.',
      'Pleinvue est la solution de nettoyage intestinal prescrite. Elle contient deux sachets. Pour préparer chaque dose, dissolvez un sachet dans cinq cents millilitres d\'eau, remuez bien et buvez deux cent cinquante millilitres toutes les quinze minutes. Ne prenez pas Pleinvue le ventre plein.',
      'L\'après-midi ou le soir précédant la coloscopie, entre dix-sept et vingt heures, préparez la solution avec le premier sachet et buvez-la lentement. Vous pouvez ajouter du jus de citron pour améliorer le goût. Buvez froid. L\'effet laxatif commencera en trente à soixante minutes. Restez près des toilettes.',
      'Médicaments. Vous devez suspendre l\'Aspirine ou autres inhibiteurs de l\'agrégation plaquettaire comme Adiro, Iscover, Disgren, Tiklid ou Plavix entre 3 et 8 jours avant l\'examen. Consultez votre médecin en cas de doute. Si vous prenez du Sintrom ou un autre anticoagulant comme Xarelto ou Pradaxa, vous devez consulter votre médecin pour évaluer sa suspension ou son remplacement. En cas de maladie cardiaque, apportez votre électrocardiogramme, échocardiogramme et les instructions de votre cardiologue. Prévenez si une prophylaxie antibiotique est requise.',
      'Le matin de la coloscopie, au moins quatre heures avant la procédure, préparez la solution avec le deuxième sachet et buvez-la. Terminez de la boire au moins deux heures avant la procédure. Ne mangez rien après avoir terminé la deuxième dose. Vous pouvez seulement boire de l\'eau jusqu\'à deux heures avant.',
      'Important. Ne buvez pas d\'alcool, de lait, ou quoi que ce soit de rouge ou violet, comme du jus de fruits rouges, ou d\'autres boissons contenant de la pulpe. Ne mangez pas pendant la prise de Pleinvue et jusqu\'après la procédure clinique. Vous ne pourrez pas conduire le jour de la coloscopie ni utiliser de machines dangereuses. N\'oubliez pas d\'apporter les consentements de coloscopie et de sédation signés. Venez accompagné à l\'examen par quelqu\'un qui peut conduire ou vous aider à rentrer chez vous.',
      'Le jour de la coloscopie, arrivez à jeun, apportez votre pièce d\'identité et les consentements signés, et venez accompagné car vous ne pourrez pas conduire. Apportez également vos anciens rapports médicaux et votre liste de médicaments. La durée approximative de la procédure est de trente à soixante minutes, et le temps total au centre sera de deux à trois heures.',
      'Vous avez complété toutes les informations de préparation. N\'oubliez pas de suivre le régime indiqué, de prendre Pleinvue selon les instructions, de venir accompagné le jour de la procédure et d\'apporter les documents demandés. Le docteur Nardulli et son équipe sont à votre disposition. Bonne chance pour votre coloscopie !',
    ],
  },
  de: {
    langName: 'Deutsch', flag: '🇩🇪', dir: 'ltr',
    appTitle: 'Koloskopie-Vorbereitung',
    appSubtitle: 'Schritt-für-Schritt-Anleitung',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Starten',
    nextBtn: 'Weiter',
    prevBtn: 'Zurück',
    audioBtn: 'Anhören',
    audioStop: 'Stopp',
    audioLoading: 'Laden...',
    stepOf: (c, t) => `Schritt ${c} von ${t}`,
    screens: [
      { title: 'Ballaststoffarme Ernährung', description: '3 Tage vor der Koloskopie ballaststoffarme Diät:\n• Weißbrot, weißer Reis, Nudeln\n• Fleisch: Huhn, Pute, Kalb, Schwein\n• Fisch und Meeresfrüchte\n• Eier\n• Milchprodukte\n• Säfte ohne Fruchtfleisch\n• Wasser, Kräutertee, Kaffee\n\n❌ Vermeiden: Gemüse, Obst, Hülsenfrüchte, Nüsse, Vollkorn', icon: '🥗', color: '#2db5a0' },
      { title: 'Allgemeine Vorbereitung', description: 'Übersicht der Vorbereitung:\n\n📅 3 Tage vorher: Ballaststoffarme Ernährung\n📅 Vortag: Nur klare Flüssigkeiten + Pleinvue® nehmen\n📅 Tag der Koloskopie: Nüchtern in die Klinik\n\nBitte befolgen Sie alle Anweisungen sorgfältig.', icon: '📋', color: '#1a7a6e' },
      { title: 'Ballaststoffarme Ernährung', description: 'In den 3 Tagen davor komplett vermeiden:\n\n❌ Gemüse und Salate\n❌ Obst (einschließlich Säfte mit Fruchtfleisch)\n❌ Hülsenfrüchte (Linsen, Kichererbsen, Bohnen)\n❌ Nüsse\n❌ Vollkornbrot oder Cerealien\n❌ Brauner Reis\n\n✅ Bei Unsicherheit über ein Lebensmittel: Lieber meiden.', icon: '🥗', color: '#2db5a0' },
      { title: 'Klare Flüssigkeiten', description: 'Am Vortag der Koloskopie nur klare Flüssigkeiten:\n\n✅ Erlaubt:\n• Wasser\n• Hühner- oder Gemüsebrühe (ohne Einlage)\n• Kräutertee, Tee oder Kaffee (ohne Milch)\n• Klares Gelee\n• Saft ohne Fruchtfleisch (nicht rot/lila)\n\n❌ Verboten:\n• Milch und Milchprodukte\n• Alkohol\n• Rote oder lila Flüssigkeiten', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Ihre Vorbereitung', description: 'Pleinvue® ist die verschriebene Darmreinigungslösung.\n\n📦 Kit-Inhalt:\n• 2 Pulversachets (Dosen A und B)\n\n🧪 Zubereitung jeder Dosis:\n1. 1 Sachet in 500 ml Wasser auflösen\n2. Gut rühren bis vollständig aufgelöst\n3. 250 ml alle 15 Minuten trinken\n\n⚠️ Nicht auf nüchternen Magen nehmen', icon: '💊', color: '#c9974a' },
      { title: '1. Dosis Pleinvue®', description: '📅 Nachmittag/Abend vor der Koloskopie:\n\n🕔 Zwischen 17:00 und 20:00 Uhr:\n1. Lösung mit dem ersten Sachet zubereiten\n2. 250 ml alle 15 Minuten trinken\n3. Danach viel Wasser trinken\n\n💡 Tipps:\n• Zitronensaft für besseren Geschmack\n• Kalt trinken erleichtert die Einnahme\n• In der Nähe der Toilette bleiben\n• Abführwirkung in 30–60 Minuten', icon: '🌅', color: '#e8a84a' },
      { title: 'Medikamente', description: '• Setzen Sie Aspirin oder andere Thrombozytenaggregationshemmer wie Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® 3 bis 8 Tage vor der Untersuchung ab – konsultieren Sie im Zweifelsfall Ihren Arzt.\n• Wenn Sie Sintrom® oder ein anderes Antikoagulans (Xarelto®, Pradaxa®...) einnehmen, konsultieren Sie Ihren Arzt, um das Absetzen oder Ersetzen zu beurteilen.\n• Bei Herzerkrankungen: Bringen Sie Ihr Elektrokardiogramm, Echokardiogramm und die Anweisungen Ihres Kardiologen mit. MELDEN SIE, WENN EINE ANTIBIOTIKAPROPHYLAXE ERFORDERLICH IST.\n• Orales Eisen 7 Tage vor der Koloskopie absetzen.\n• Es ist NICHT notwendig, andere Medikamente abzusetzen – bis zu 12 Stunden vor dem Test einnehmen.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2. Dosis Pleinvue®', description: '📅 Morgen der Koloskopie:\n\n🕔 Mindestens 4 Stunden vor dem Eingriff:\n1. Lösung mit dem zweiten Sachet zubereiten\n2. 250 ml alle 15 Minuten trinken\n3. Mindestens 2 Stunden vor der Koloskopie fertig trinken\n\n⚠️ Sehr wichtig:\n• Nach der zweiten Dosis nichts mehr essen\n• Nur Wasser bis 2 Stunden vorher\n• Nüchtern und sauber zur Klinik', icon: '🌙', color: '#2d6fad' },
      { title: 'Wichtig', description: '• Trinken Sie keinen Alkohol, keine Milch oder irgendetwas Rotes oder Lila (z. B. Beerensaft) oder andere Getränke mit Fruchtfleisch.\n• Essen Sie nicht während der Einnahme von Pleinvue® und bis nach dem klinischen Eingriff.\n• Sie dürfen am Tag der Koloskopie nicht Auto fahren oder gefährliche Maschinen bedienen.\n• BRINGEN SIE DIE UNTERSCHRIEBENEN EINWILLIGUNGEN FÜR KOLOSKOPIE UND SEDIERUNG MIT.\n• Kommen Sie in Begleitung zur Untersuchung mit jemandem, der fahren oder Ihnen bei der Heimkehr helfen kann.\n• Es besteht die Möglichkeit, dass Sie im Falle von therapeutischen Eingriffen, wie z. B. Polypenentfernung, Ihre Verpflichtungen am nächsten Tag absagen müssen.', icon: '⚠️', color: '#d97706' },
      { title: 'Tag der Koloskopie', description: '📋 Checkliste für den Eingriffstag:\n\n✅ Nüchtern erscheinen (2 Std. vorher nichts essen/trinken)\n✅ Personalausweis mitbringen\n✅ Unterschriebene Einwilligungen mitbringen\n✅ Begleitung mitbringen (KEIN Autofahren)\n✅ Frühere medizinische Berichte mitbringen\n✅ Medikamentenliste mitbringen\n✅ Bequeme, lockere Kleidung\n\n⏱️ Ungefähre Dauer: 30–60 Minuten\n🏥 Gesamtzeit in der Klinik: 2–3 Stunden', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Ihr Arzt steht für alle Fragen zur Verfügung.\n\nBei Fragen zur Vorbereitung:\n\n📞 Kontaktieren Sie die Klinik vor dem Eingriff\n\n✅ Sie haben alle Vorbereitungsinformationen abgeschlossen.\n\nDenken Sie daran:\n• Die angegebene Diät einhalten\n• Pleinvue® wie angewiesen einnehmen\n• Am Eingriffstag in Begleitung kommen\n• Die erforderlichen Dokumente mitbringen\n\nViel Erfolg bei Ihrer Koloskopie!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Drei Tage vor Ihrer Koloskopie halten Sie eine ballaststoffarme Diät ein. Sie dürfen Weißbrot, weißen Reis, Nudeln, Fleisch wie Huhn oder Rind, Fisch, Eier und Milchprodukte essen. Sie müssen Gemüse, Obst, Hülsenfrüchte, Nüsse und Vollkornprodukte komplett meiden.',
      'Hier ist die Zusammenfassung Ihrer Vorbereitung. Drei Tage vorher: ballaststoffarme Diät. Am Vortag: nur klare Flüssigkeiten und Pleinvue nehmen. Am Tag der Koloskopie: nüchtern in die Klinik.',
      'Denken Sie daran, dass Sie in den drei Tagen davor Gemüse, Salate, Obst, Säfte mit Fruchtfleisch, Hülsenfrüchte, Nüsse, Vollkornbrot und Cerealien komplett meiden müssen. Bei Unsicherheit über ein Lebensmittel ist es besser, es zu meiden.',
      'Am Vortag der Koloskopie dürfen Sie nur klare Flüssigkeiten trinken: Wasser, Brühe ohne Einlage, Kräutertee, Tee oder Kaffee ohne Milch, klares Gelee und Säfte ohne Fruchtfleisch, die nicht rot oder lila sind. Milch, Alkohol und rote oder lila Flüssigkeiten sind verboten.',
      'Pleinvue ist die verschriebene Darmreinigungslösung. Sie enthält zwei Sachets. Zur Zubereitung jeder Dosis lösen Sie ein Sachet in fünfhundert Millilitern Wasser auf, rühren gut um und trinken zweihundertfünfzig Milliliter alle fünfzehn Minuten. Nehmen Sie Pleinvue nicht auf nüchternen Magen.',
      'Am Nachmittag oder Abend vor der Koloskopie, zwischen siebzehn und zwanzig Uhr, bereiten Sie die Lösung mit dem ersten Sachet zu und trinken sie langsam. Sie können Zitronensaft hinzufügen, um den Geschmack zu verbessern. Trinken Sie es kalt. Die Abführwirkung beginnt nach dreißig bis sechzig Minuten. Bleiben Sie in der Nähe der Toilette.',
      'Medikamente. Sie müssen Aspirin oder andere Thrombozytenaggregationshemmer wie Adiro, Iscover, Disgren, Tiklid oder Plavix zwischen drei und acht Tagen vor der Untersuchung absetzen. Konsultieren Sie im Zweifelsfall Ihren Arzt. Wenn Sie Sintrom oder ein anderes Antikoagulans wie Xarelto oder Pradaxa einnehmen, müssen Sie Ihren Arzt konsultieren. Bei Herzerkrankungen bringen Sie Ihr Elektrokardiogramm, Echokardiogramm und die Anweisungen Ihres Kardiologen mit.',
      'Am Morgen der Koloskopie, mindestens vier Stunden vor dem Eingriff, bereiten Sie die Lösung mit dem zweiten Sachet zu und trinken sie. Beenden Sie das Trinken mindestens zwei Stunden vor dem Eingriff. Essen Sie nach der zweiten Dosis nichts mehr. Sie dürfen nur Wasser bis zwei Stunden vorher trinken.',
      'Wichtig. Trinken Sie keinen Alkohol, keine Milch oder irgendetwas Rotes oder Lila, wie Beerensaft, oder andere Getränke mit Fruchtfleisch. Essen Sie nicht während der Einnahme von Pleinvue und bis nach dem Eingriff. Sie dürfen am Tag der Koloskopie nicht Auto fahren. Denken Sie daran, die unterschriebenen Einwilligungen für Koloskopie und Sedierung mitzubringen. Kommen Sie in Begleitung.',
      'Am Tag der Koloskopie erscheinen Sie nüchtern, bringen Ihren Personalausweis und die unterschriebenen Einwilligungen mit und kommen in Begleitung, da Sie nicht Auto fahren dürfen. Bringen Sie auch frühere medizinische Berichte und Ihre Medikamentenliste mit. Der Eingriff dauert ungefähr dreißig bis sechzig Minuten, und die Gesamtzeit in der Klinik beträgt zwei bis drei Stunden.',
      'Sie haben alle Vorbereitungsinformationen abgeschlossen. Denken Sie daran, die angegebene Diät einzuhalten, Pleinvue wie angewiesen einzunehmen, am Eingriffstag in Begleitung zu kommen und die erforderlichen Dokumente mitzubringen. Doktor Nardulli und sein Team stehen Ihnen zur Verfügung. Viel Erfolg bei Ihrer Koloskopie!',
    ],
  },
  it: {
    langName: 'Italiano', flag: '🇮🇹', dir: 'ltr',
    appTitle: 'Preparazione alla Colonscopia',
    appSubtitle: 'Guida passo dopo passo',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Inizia',
    nextBtn: 'Avanti',
    prevBtn: 'Indietro',
    audioBtn: 'Ascolta',
    audioStop: 'Ferma',
    audioLoading: 'Caricamento...',
    stepOf: (c, t) => `Passo ${c} di ${t}`,
    screens: [
      { title: 'Dieta senza Fibre', description: '3 giorni prima della colonscopia seguire una dieta senza fibre:\n• Pane bianco, riso bianco, pasta\n• Carni: pollo, tacchino, vitello, maiale\n• Pesce e frutti di mare\n• Uova\n• Latticini (latte, yogurt naturale, formaggio)\n• Succhi senza polpa\n• Acqua, tisane, caffè, tè\n\n❌ Evitare: verdure, frutta, legumi, noci, cereali integrali', icon: '🥗', color: '#2db5a0' },
      { title: 'Preparazione Generale', description: 'Riassunto della preparazione completa:\n\n📅 3 giorni prima: Dieta senza fibre\n📅 Giorno prima: Solo liquidi chiari + prendere Pleinvue®\n📅 Giorno della colonscopia: A digiuno, recarsi al centro\n\nSeguire attentamente tutte le istruzioni.', icon: '📋', color: '#1a7a6e' },
      { title: 'Dieta senza Fibre', description: 'Nei 3 giorni precedenti evitare completamente:\n\n❌ Verdure e insalate\n❌ Frutta (inclusi succhi con polpa)\n❌ Legumi (lenticchie, ceci, fagioli)\n❌ Frutta secca\n❌ Pane integrale o cereali\n❌ Riso integrale\n\n✅ In caso di dubbio su un alimento, è meglio evitarlo.', icon: '🥗', color: '#2db5a0' },
      { title: 'Dieta Liquidi Chiari', description: 'Il giorno prima della colonscopia solo liquidi chiari:\n\n✅ Consentito:\n• Acqua\n• Brodo di pollo o verdure (senza solidi)\n• Tisane, tè o caffè (senza latte)\n• Gelatine trasparenti\n• Succhi senza polpa (non rossi o viola)\n\n❌ Vietato:\n• Latte e latticini\n• Alcool\n• Liquidi rossi o viola', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — La Sua Preparazione', description: 'Pleinvue® è la soluzione prescritta per la pulizia intestinale.\n\n📦 Contenuto del kit:\n• 2 bustine di polvere (dosi A e B)\n\n🧪 Preparazione di ogni dose:\n1. Sciogliere 1 bustina in 500 ml di acqua\n2. Mescolare bene fino a completa dissoluzione\n3. Bere 250 ml ogni 15 minuti\n\n⚠️ Non assumere a stomaco pieno', icon: '💊', color: '#c9974a' },
      { title: '1a Dose di Pleinvue®', description: '📅 Il pomeriggio/sera prima della colonscopia:\n\n🕔 Tra le 17:00 e le 20:00:\n1. Preparare la soluzione con la prima bustina\n2. Bere 250 ml ogni 15 minuti\n3. Bere abbondante acqua successivamente\n\n💡 Consigli:\n• Aggiungere succo di limone per migliorare il sapore\n• Berlo freddo per facilitare l\'assunzione\n• Restare vicino al bagno\n• Effetto lassativo in 30–60 minuti', icon: '🌅', color: '#e8a84a' },
      { title: 'Farmaci', description: '• Sospendere Aspirina o altri inibitori dell\'aggregazione piastrinica come Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® tra 3 e 8 giorni prima dell\'esame – consulti il medico in caso di dubbi.\n• In caso di assunzione di Sintrom® o altro anticoagulante (Xarelto®, Pradaxa®…), consultare il medico per valutarne la sospensione o sostituzione.\n• In caso di patologia cardiaca: Portare l\'elettrocardiogramma, l\'ecocardiogramma e le indicazioni del cardiologo. AVVISARE SE È RICHIESTA PROFILASSI ANTIBIOTICA.\n• Ferro orale, sospendere 7 giorni prima della colonscopia.\n• NON è necessario sospendere altri farmaci – assumere fino a 12 ore prima del test.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2a Dose di Pleinvue®', description: '📅 La mattina della colonscopia:\n\n🕔 Almeno 4 ore prima della procedura:\n1. Preparare la soluzione con la seconda bustina\n2. Bere 250 ml ogni 15 minuti\n3. Terminare di bere almeno 2 ore prima\n\n⚠️ Molto importante:\n• Non mangiare nulla dopo la seconda dose\n• Solo acqua fino a 2 ore prima\n• Arrivare pulito e a digiuno', icon: '🌙', color: '#2d6fad' },
      { title: 'Importante', description: '• Non beva alcol, latte, o nulla di colore rosso o viola (ad esempio, succo di frutti rossi) o altre bevande contenenti polpa.\n• Non mangi mentre assume Pleinvue® e fino a dopo la procedura clinica.\n• Non potrà guidare il giorno della colonscopia né manovrare macchinari pericolosi.\n• PORTARE I CONSENSI DI COLONSCOPIA E SEDAZIONE FIRMATI.\n• Si rechi all\'esame accompagnato da qualcuno che possa guidare o assisterla nel ritorno a casa.\n• Esiste la possibilità che, in caso di interventi terapeutici, come l\'asportazione di polipi, sia necessario annullare i propri impegni il giorno successivo.', icon: '⚠️', color: '#d97706' },
      { title: 'Giorno della Colonscopia', description: '📋 Lista di controllo per il giorno della procedura:\n\n✅ Arrivare a digiuno (niente da mangiare/bere 2h prima)\n✅ Portare documento d\'identità\n✅ Portare i consensi firmati\n✅ Venire accompagnati (NON si può guidare)\n✅ Portare referti medici precedenti\n✅ Portare lista dei farmaci attuali\n✅ Abiti comodi e larghi\n\n⏱️ Durata approssimativa: 30–60 minuti\n🏥 Tempo totale al centro: 2–3 ore', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Il suo medico è disponibile per qualsiasi domanda.\n\nSe ha dubbi sulla preparazione:\n\n📞 Contatti la clinica prima della procedura\n\n✅ Ha completato tutte le informazioni di preparazione.\n\nRicordi:\n• Seguire la dieta indicata\n• Prendere Pleinvue® come da istruzioni\n• Venire accompagnato il giorno della procedura\n• Portare i documenti richiesti\n\nBuona fortuna con la sua colonscopia!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Tre giorni prima della colonscopia, segua una dieta senza fibre. Può mangiare pane bianco, riso bianco, pasta, carni come pollo o manzo, pesce, uova e latticini. Deve evitare completamente verdure, frutta, legumi, frutta secca e cereali integrali.',
      'Ecco il riassunto della preparazione. Tre giorni prima: dieta senza fibre. Il giorno prima: solo liquidi chiari e Pleinvue. Il giorno della colonscopia: arrivare a digiuno al centro medico.',
      'Ricordi che nei tre giorni precedenti deve evitare completamente verdure, insalate, frutta, succhi con polpa, legumi, frutta secca, pane integrale e cereali. In caso di dubbio su un alimento, è meglio evitarlo.',
      'Il giorno prima della colonscopia può assumere solo liquidi chiari: acqua, brodo senza solidi, tisane, tè o caffè senza latte, gelatine trasparenti e succhi senza polpa non rossi né viola. Latte, alcool e liquidi rossi o viola sono vietati.',
      'Pleinvue è la soluzione prescritta per la pulizia intestinale. Contiene due bustine. Per preparare ogni dose, sciogliere una bustina in cinquecento millilitri di acqua, mescolare bene e bere duecentocinquanta millilitri ogni quindici minuti. Non assumere Pleinvue a stomaco pieno.',
      'Il pomeriggio o la sera prima della colonscopia, tra le diciassette e le venti, preparare la soluzione con la prima bustina e berla lentamente. È possibile aggiungere succo di limone per migliorare il sapore. Berla fredda. L\'effetto lassativo inizierà in trenta-sessanta minuti. Restare vicino al bagno.',
      'Farmaci. Deve sospendere Aspirina o altri inibitori dell\'aggregazione piastrinica come Adiro, Iscover, Disgren, Tiklid o Plavix tra 3 e 8 giorni prima dell\'esame. Consulti il medico in caso di dubbi. In caso di assunzione di Sintrom o altro anticoagulante come Xarelto o Pradaxa, deve consultare il medico. In caso di patologia cardiaca, portare l\'elettrocardiogramma e le indicazioni del cardiologo.',
      'La mattina della colonscopia, almeno quattro ore prima della procedura, preparare la soluzione con la seconda bustina e berla. Terminare di berla almeno due ore prima della procedura. Non mangiare nulla dopo la seconda dose. Solo acqua fino a due ore prima.',
      'Importante. Non beva alcol, latte, o nulla di colore rosso o viola, come succo di frutti rossi, o altre bevande contenenti polpa. Non mangi mentre assume Pleinvue e fino a dopo la procedura clinica. Non potrà guidare il giorno della colonscopia. Ricordi di portare i consensi di colonscopia e sedazione firmati. Si rechi all\'esame accompagnato da qualcuno che possa guidare o assisterla nel ritorno a casa.',
      'Il giorno della colonscopia, arrivare a digiuno, portare documento d\'identità e i consensi firmati, e venire accompagnati perché non si potrà guidare. Portare anche referti medici precedenti e la lista dei farmaci. La durata approssimativa è di trenta-sessanta minuti, e il tempo totale al centro sarà di due-tre ore.',
      'Ha completato tutte le informazioni di preparazione. Ricordi di seguire la dieta indicata, prendere Pleinvue come da istruzioni, venire accompagnato il giorno della procedura e portare i documenti richiesti. Il dottor Nardulli e il suo team sono a sua disposizione. Buona fortuna con la sua colonscopia!',
    ],
  },
  pt: {
    langName: 'Português', flag: '🇵🇹', dir: 'ltr',
    appTitle: 'Preparação para Colonoscopia',
    appSubtitle: 'Guia passo a passo',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Começar',
    nextBtn: 'Próximo',
    prevBtn: 'Anterior',
    audioBtn: 'Ouvir',
    audioStop: 'Parar',
    audioLoading: 'A carregar...',
    stepOf: (c, t) => `Passo ${c} de ${t}`,
    screens: [
      { title: 'Dieta sem Fibra', description: '3 dias antes da colonoscopia siga uma dieta sem fibra:\n• Pão branco, arroz branco, massa\n• Carnes: frango, peru, vitela, porco\n• Peixe e marisco\n• Ovos\n• Laticínios (leite, iogurte natural, queijo)\n• Sumos sem polpa\n• Água, infusões, café, chá\n\n❌ Evitar: legumes, frutas, leguminosas, frutos secos, cereais integrais', icon: '🥗', color: '#2db5a0' },
      { title: 'Preparação Geral', description: 'Resumo da preparação completa:\n\n📅 3 dias antes: Dieta sem fibra\n📅 Dia anterior: Apenas líquidos claros + tomar Pleinvue®\n📅 Dia da colonoscopia: Em jejum, ir ao centro\n\nSiga todas as instruções rigorosamente.', icon: '📋', color: '#1a7a6e' },
      { title: 'Dieta sem Fibra', description: 'Nos 3 dias anteriores evitar completamente:\n\n❌ Legumes e saladas\n❌ Frutas (incluindo sumos com polpa)\n❌ Leguminosas (lentilhas, grão-de-bico, feijão)\n❌ Frutos secos\n❌ Pão integral ou cereais\n❌ Arroz integral\n\n✅ Em caso de dúvida sobre um alimento, é melhor evitá-lo.', icon: '🥗', color: '#2db5a0' },
      { title: 'Dieta de Líquidos Claros', description: 'No dia anterior à colonoscopia apenas líquidos claros:\n\n✅ Permitido:\n• Água\n• Caldo de frango ou legumes (sem sólidos)\n• Infusões, chá ou café (sem leite)\n• Gelatinas transparentes\n• Sumos sem polpa (não vermelhos/roxos)\n\n❌ Proibido:\n• Leite e laticínios\n• Álcool\n• Líquidos vermelhos ou roxos', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — A Sua Preparação', description: 'Pleinvue® é a solução de limpeza intestinal prescrita.\n\n📦 Conteúdo do kit:\n• 2 saquetas de pó (doses A e B)\n\n🧪 Preparação de cada dose:\n1. Dissolver 1 saqueta em 500 ml de água\n2. Agitar bem até dissolver completamente\n3. Beber 250 ml de 15 em 15 minutos\n\n⚠️ Não tomar com o estômago cheio', icon: '💊', color: '#c9974a' },
      { title: '1ª Dose de Pleinvue®', description: '📅 A tarde/noite anterior à colonoscopia:\n\n🕔 Entre as 17h00 e as 20h00:\n1. Prepare a solução com a primeira saqueta\n2. Beba 250 ml de 15 em 15 minutos\n3. Beba bastante água a seguir\n\n💡 Dicas:\n• Adicione sumo de limão para melhorar o sabor\n• Beba fria para facilitar a ingestão\n• Fique perto de uma casa de banho\n• Efeito laxativo em 30–60 minutos', icon: '🌅', color: '#e8a84a' },
      { title: 'Medicação', description: '• Suspender Aspirina ou outros inibidores da agregação plaquetária como Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® entre 3 e 8 dias antes do exame – consulte o seu médico se tiver dúvidas.\n• No caso de tomar Sintrom® ou outro anticoagulante (Xarelto®, Pradaxa®…), deve consultar o seu médico para avaliar a sua suspensão ou substituição.\n• Em caso de patologia cardíaca: Traga o eletrocardiograma, ecocardiograma e as indicações do seu cardiologista. AVISAR SE FOR NECESSÁRIA PROFILAXIA ANTIBIÓTICA.\n• Ferro oral, suspender 7 dias antes da colonoscopia.\n• NÃO é necessário suspender outros medicamentos – tomar até 12 horas antes do teste.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2ª Dose de Pleinvue®', description: '📅 A manhã da colonoscopia:\n\n🕔 Pelo menos 4 horas antes da colonoscopia:\n1. Prepare a solução com a segunda saqueta\n2. Beba 250 ml de 15 em 15 minutos\n3. Termine de beber pelo menos 2 horas antes\n\n⚠️ Muito importante:\n• Não coma nada após terminar a segunda dose\n• Apenas água até 2 horas antes\n• Chegue limpo e em jejum', icon: '🌙', color: '#2d6fad' },
      { title: 'Importante', description: '• Não beba álcool, leite, ou nada de cor vermelha ou roxa (por exemplo, sumo de frutos vermelhos) ou outras bebidas que contenham polpa.\n• Não coma enquanto toma Pleinvue® e até depois do procedimento clínico.\n• Não poderá conduzir no dia da colonoscopia nem manusear máquinas perigosas.\n• TRAZER OS CONSENTIMENTOS DE COLONOSCOPIA E SEDAÇÃO ASSINADOS.\n• Dirija-se ao exame acompanhado por alguém que possa conduzir ou auxiliá-lo no regresso a casa.\n• Existe a possibilidade de que, em caso de intervenções terapêuticas, como extração de pólipos, seja necessário cancelar os seus compromissos no dia seguinte.', icon: '⚠️', color: '#d97706' },
      { title: 'Dia da Colonoscopia', description: '📋 Lista de verificação para o dia do procedimento:\n\n✅ Chegar em jejum (sem comer/beber 2h antes)\n✅ Trazer documento de identificação\n✅ Trazer consentimentos assinados\n✅ Vir acompanhado (NÃO pode conduzir)\n✅ Trazer relatórios médicos anteriores\n✅ Trazer lista de medicamentos atuais\n✅ Roupa confortável e folgada\n\n⏱️ Duração aproximada: 30–60 minutos\n🏥 Tempo total no centro: 2–3 horas', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ O seu médico está disponível para qualquer dúvida.\n\nSe tiver questões sobre a preparação:\n\n📞 Contacte a clínica antes do procedimento\n\n✅ Completou toda a informação de preparação.\n\nLembre-se:\n• Seguir a dieta indicada\n• Tomar Pleinvue® conforme as instruções\n• Vir acompanhado no dia do procedimento\n• Trazer os documentos solicitados\n\nBoa sorte na sua colonoscopia!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Três dias antes da colonoscopia, siga uma dieta sem fibra. Pode comer pão branco, arroz branco, massa, carnes como frango ou vaca, peixe, ovos e laticínios. Deve evitar completamente legumes, frutas, leguminosas, frutos secos e cereais integrais.',
      'Aqui está o resumo da preparação. Três dias antes: dieta sem fibra. No dia anterior: apenas líquidos claros e tomar Pleinvue. No dia da colonoscopia: chegar em jejum ao centro médico.',
      'Lembre-se que nos três dias anteriores deve evitar completamente legumes, saladas, frutas, sumos com polpa, leguminosas, frutos secos, pão integral e cereais. Em caso de dúvida sobre um alimento, é melhor evitá-lo.',
      'No dia anterior à colonoscopia só pode tomar líquidos claros: água, caldo sem sólidos, infusões, chá ou café sem leite, gelatinas transparentes e sumos sem polpa que não sejam vermelhos ou roxos. Leite, álcool e líquidos vermelhos ou roxos são proibidos.',
      'Pleinvue é a solução de limpeza intestinal prescrita. Contém duas saquetas. Para preparar cada dose, dissolver uma saqueta em quinhentos mililitros de água, agitar bem e beber duzentos e cinquenta mililitros de quinze em quinze minutos. Não tomar Pleinvue com o estômago cheio.',
      'A tarde ou noite anterior à colonoscopia, entre as dezassete e as vinte horas, prepare a solução com a primeira saqueta e beba-a lentamente. Pode adicionar sumo de limão para melhorar o sabor. Beba fria. O efeito laxativo começará em trinta a sessenta minutos. Fique perto de uma casa de banho.',
      'Medicação. Deve suspender Aspirina ou outros inibidores da agregação plaquetária como Adiro, Iscover, Disgren, Tiklid ou Plavix entre 3 e 8 dias antes do exame. Consulte o seu médico se tiver dúvidas. No caso de tomar Sintrom ou outro anticoagulante como Xarelto ou Pradaxa, deve consultar o seu médico. Em caso de patologia cardíaca, traga o eletrocardiograma e as indicações do seu cardiologista.',
      'Na manhã da colonoscopia, pelo menos quatro horas antes do procedimento, prepare a solução com a segunda saqueta e beba-a. Termine de beber pelo menos duas horas antes do procedimento. Não coma nada após terminar a segunda dose. Apenas água até duas horas antes.',
      'Importante. Não beba álcool, leite, ou nada de cor vermelha ou roxa, como sumo de frutos vermelhos, ou outras bebidas que contenham polpa. Não coma enquanto toma Pleinvue e até depois do procedimento clínico. Não poderá conduzir no dia da colonoscopia. Lembre-se de trazer os consentimentos de colonoscopia e sedação assinados. Venha acompanhado por alguém que possa conduzir.',
      'No dia da colonoscopia, chegue em jejum, traga documento de identificação e os consentimentos assinados, e venha acompanhado pois não poderá conduzir. Traga também relatórios médicos anteriores e a sua lista de medicamentos. A duração aproximada é de trinta a sessenta minutos, e o tempo total no centro será de duas a três horas.',
      'Completou toda a informação de preparação. Lembre-se de seguir a dieta indicada, tomar Pleinvue conforme as instruções, vir acompanhado no dia do procedimento e trazer os documentos solicitados. O doutor Nardulli e a sua equipa estão à sua disposição. Boa sorte na sua colonoscopia!',
    ],
  },
  ru: {
    langName: 'Русский', flag: '🇷🇺', dir: 'ltr',
    appTitle: 'Подготовка к колоноскопии',
    appSubtitle: 'Пошаговое руководство',
    doctorLabel: 'Др. Нардулли',
    startBtn: 'Начать',
    nextBtn: 'Далее',
    prevBtn: 'Назад',
    audioBtn: 'Слушать',
    audioStop: 'Стоп',
    audioLoading: 'Загрузка...',
    stepOf: (c, t) => `Шаг ${c} из ${t}`,
    screens: [
      { title: 'Диета без клетчатки', description: 'За 3 дня до колоноскопии соблюдайте диету без клетчатки:\n• Белый хлеб, белый рис, паста\n• Мясо: курица, индейка, телятина, свинина\n• Рыба и морепродукты\n• Яйца\n• Молочные продукты\n• Соки без мякоти\n• Вода, травяные чаи, кофе\n\n❌ Избегать: овощи, фрукты, бобовые, орехи, цельнозерновые', icon: '🥗', color: '#2db5a0' },
      { title: 'Общая подготовка', description: 'Краткое изложение полной подготовки:\n\n📅 За 3 дня: Диета без клетчатки\n📅 Накануне: Только прозрачные жидкости + Плейнвью®\n📅 День колоноскопии: Натощак в клинику\n\nСтрого следуйте инструкциям для успешной колоноскопии.', icon: '📋', color: '#1a7a6e' },
      { title: 'Диета без клетчатки', description: 'В течение 3 дней до процедуры полностью избегайте:\n\n❌ Овощи и салаты\n❌ Фрукты (включая соки с мякотью)\n❌ Бобовые (чечевица, нут, фасоль)\n❌ Орехи\n❌ Цельнозерновой хлеб или крупы\n❌ Коричневый рис\n\n✅ При сомнениях в продукте — лучше избежать.', icon: '🥗', color: '#2db5a0' },
      { title: 'Прозрачные жидкости', description: 'За день до колоноскопии только прозрачные жидкости:\n\n✅ Разрешено:\n• Вода\n• Куриный или овощной бульон (без твёрдых частиц)\n• Травяные чаи, чай или кофе (без молока)\n• Прозрачное желе\n• Соки без мякоти (не красные/фиолетовые)\n\n❌ Запрещено:\n• Молоко и молочные продукты\n• Алкоголь\n• Красные или фиолетовые жидкости', icon: '🥤', color: '#4db8a8' },
      { title: 'Плейнвью® — Ваша подготовка', description: 'Плейнвью® — это назначенный раствор для очищения кишечника.\n\n📦 Содержимое набора:\n• 2 пакетика порошка (дозы A и B)\n\n🧪 Приготовление каждой дозы:\n1. Растворите 1 пакетик в 500 мл воды\n2. Хорошо перемешайте до полного растворения\n3. Пейте по 250 мл каждые 15 минут\n\n⚠️ Не принимать натощак', icon: '💊', color: '#c9974a' },
      { title: '1-я доза Плейнвью®', description: '📅 Вечером накануне колоноскопии:\n\n🕔 Между 17:00 и 20:00:\n1. Приготовьте раствор из первого пакетика\n2. Пейте по 250 мл каждые 15 минут\n3. Пейте много воды после\n\n💡 Советы:\n• Добавьте лимонный сок для улучшения вкуса\n• Пейте холодным для облегчения приёма\n• Оставайтесь рядом с туалетом\n• Слабительный эффект через 30–60 минут', icon: '🌅', color: '#e8a84a' },
      { title: 'Медикаменты', description: '• Приостановить приём Аспирина или других ингибиторов агрегации тромбоцитов, таких как Adiro®, Iscover®, Disgren®, Tiklid®, Plavix®, за 3-8 дней до исследования – проконсультируйтесь с врачом при сомнениях.\n• В случае приёма Sintrom® или другого антикоагулянта (Xarelto®, Pradaxa®...), проконсультируйтесь с врачом для оценки его отмены или замены.\n• При сердечной патологии: Принесите электрокардиограмму, эхокардиограмму и указания вашего кардиолога. СООБЩИТЕ, ЕСЛИ ТРЕБУЕТСЯ АНТИБИОТИКОПРОФИЛАКТИКА.\n• Пероральное железо, отменить за 7 дней до колоноскопии.\n• НЕТ необходимости отменять другие лекарства – принимать до 12 часов до теста.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2-я доза Плейнвью®', description: '📅 Утром в день колоноскопии:\n\n🕔 Минимум за 4 часа до процедуры:\n1. Приготовьте раствор из второго пакетика\n2. Пейте по 250 мл каждые 15 минут\n3. Закончите пить минимум за 2 часа до колоноскопии\n\n⚠️ Очень важно:\n• Не есть ничего после второй дозы\n• Только вода до 2 часов до процедуры\n• Прийти чистым и натощак', icon: '🌙', color: '#2d6fad' },
      { title: 'Важно', description: '• Не пейте алкоголь, молоко или что-либо красного или фиолетового цвета (например, ягодный сок) или другие напитки с мякотью.\n• Не ешьте во время приёма Pleinvue® и до окончания клинической процедуры.\n• Вы не сможете водить машину в день колоноскопии или управлять опасными механизмами.\n• ПРИНЕСИТЕ ПОДПИСАННЫЕ СОГЛАСИЯ НА КОЛОНОСКОПИЮ И СЕДАЦИЮ.\n• Приходите на обследование в сопровождении человека, который сможет вести машину или помочь вам вернуться домой.\n• Существует вероятность того, что в случае терапевтических вмешательств, таких как удаление полипов, вам придётся отменить свои планы на следующий день.', icon: '⚠️', color: '#d97706' },
      { title: 'День колоноскопии', description: '📋 Контрольный список на день процедуры:\n\n✅ Прийти натощак (ничего не есть/пить 2ч до)\n✅ Взять документ, удостоверяющий личность\n✅ Взять подписанные согласия\n✅ Прийти с сопровождающим (вождение ЗАПРЕЩЕНО)\n✅ Взять предыдущие медицинские заключения\n✅ Взять список текущих лекарств\n✅ Удобная, свободная одежда\n\n⏱️ Примерная продолжительность: 30–60 минут\n🏥 Общее время в центре: 2–3 часа', icon: '🏥', color: '#0d4f4a' },
      { title: 'Др. Нардулли', description: '👨‍⚕️ Ваш врач доступен для любых вопросов.\n\nЕсли у вас есть вопросы о подготовке:\n\n📞 Свяжитесь с клиникой до процедуры\n\n✅ Вы ознакомились со всей информацией о подготовке.\n\nПомните:\n• Соблюдать указанную диету\n• Принимать Плейнвью® согласно инструкции\n• Прийти с сопровождением в день процедуры\n• Взять необходимые документы\n\nУдачи на колоноскопии!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'За три дня до колоноскопии соблюдайте диету без клетчатки. Можно есть белый хлеб, белый рис, пасту, мясо — курицу, говядину или свинину, рыбу, яйца и молочные продукты. Необходимо полностью исключить овощи, фрукты, бобовые, орехи и цельнозерновые продукты.',
      'Краткое изложение вашей подготовки. За три дня: диета без клетчатки. Накануне: только прозрачные жидкости и Плейнвью. В день колоноскопии: прийти натощак в медицинский центр.',
      'Помните, что в течение трёх дней перед процедурой нужно полностью исключить овощи, салаты, фрукты, соки с мякотью, бобовые, орехи, цельнозерновой хлеб и крупы. При сомнениях в продукте лучше его избегать.',
      'Накануне колоноскопии можно употреблять только прозрачные жидкости: воду, бульон без твёрдых частиц, травяные чаи, чай или кофе без молока, прозрачное желе и соки без мякоти, которые не красные и не фиолетовые. Молоко, алкоголь и красные или фиолетовые жидкости запрещены.',
      'Плейнвью — это назначенный раствор для очищения кишечника. Он содержит два пакетика. Для приготовления каждой дозы растворите один пакетик в пятистах миллилитрах воды, хорошо перемешайте и пейте по двести пятьдесят миллилитров каждые пятнадцать минут. Не принимайте Плейнвью натощак.',
      'Вечером накануне колоноскопии, между семнадцатью и двадцатью часами, приготовьте раствор из первого пакетика и медленно выпейте его. Можно добавить лимонный сок для улучшения вкуса. Пейте холодным. Слабительный эффект начнётся через тридцать-шестьдесят минут. Оставайтесь рядом с туалетом.',
      'Медикаменты. Вы должны приостановить приём Аспирина или других ингибиторов агрегации тромбоцитов за три-восемь дней до исследования. Проконсультируйтесь с врачом при сомнениях. В случае приёма антикоагулянтов — проконсультируйтесь с врачом. При сердечной патологии принесите электрокардиограмму и указания кардиолога.',
      'Утром в день колоноскопии, минимум за четыре часа до процедуры, приготовьте раствор из второго пакетика и выпейте его. Закончите пить минимум за два часа до процедуры. Не ешьте ничего после второй дозы. Только вода до двух часов до процедуры.',
      'Важно. Не пейте алкоголь, молоко или что-либо красного или фиолетового цвета, например ягодный сок, или другие напитки с мякотью. Не ешьте во время приёма Плейнвью и до окончания процедуры. Вы не сможете водить машину в день колоноскопии. Принесите подписанные согласия на колоноскопию и седацию. Приходите с сопровождающим.',
      'В день колоноскопии приходите натощак, возьмите документ, удостоверяющий личность, и подписанные согласия, а также приходите с сопровождающим, поскольку водить машину будет запрещено. Возьмите предыдущие медицинские заключения и список лекарств. Приблизительная продолжительность — тридцать-шестьдесят минут, общее время в центре — два-три часа.',
      'Вы ознакомились со всей информацией о подготовке. Помните: соблюдайте указанную диету, принимайте Плейнвью согласно инструкции, приходите с сопровождением в день процедуры и берите необходимые документы. Доктор Нардулли и его команда к вашим услугам. Удачи на колоноскопии!',
    ],
  },
  uk: {
    langName: 'Українська', flag: '🇺🇦', dir: 'ltr',
    appTitle: 'Підготовка до колоноскопії',
    appSubtitle: 'Покрокове керівництво',
    doctorLabel: 'Др. Нардуллі',
    startBtn: 'Почати',
    nextBtn: 'Далі',
    prevBtn: 'Назад',
    audioBtn: 'Слухати',
    audioStop: 'Зупинити',
    audioLoading: 'Завантаження...',
    stepOf: (c, t) => `Крок ${c} з ${t}`,
    screens: [
      { title: 'Дієта без клітковини', description: 'За 3 дні до колоноскопії дотримуйтесь дієти без клітковини:\n• Білий хліб, білий рис, паста\n• М\'ясо: курка, індичка, телятина, свинина\n• Риба та морепродукти\n• Яйця\n• Молочні продукти\n• Соки без м\'якоті\n• Вода, трав\'яні чаї, кава\n\n❌ Уникати: овочі, фрукти, бобові, горіхи, цільнозернові', icon: '🥗', color: '#2db5a0' },
      { title: 'Загальна підготовка', description: 'Короткий зміст повної підготовки:\n\n📅 За 3 дні: Дієта без клітковини\n📅 Напередодні: Тільки прозорі рідини + Плейнвю®\n📅 День колоноскопії: Натщесерце у клініку\n\nСуворо дотримуйтесь усіх інструкцій.', icon: '📋', color: '#1a7a6e' },
      { title: 'Дієта без клітковини', description: 'Протягом 3 днів до процедури повністю уникайте:\n\n❌ Овочі та салати\n❌ Фрукти (включаючи соки з м\'якоттю)\n❌ Бобові (сочевиця, нут, квасоля)\n❌ Горіхи\n❌ Цільнозерновий хліб або крупи\n❌ Коричневий рис\n\n✅ При сумнівах щодо продукту — краще уникнути.', icon: '🥗', color: '#2db5a0' },
      { title: 'Прозорі рідини', description: 'За день до колоноскопії тільки прозорі рідини:\n\n✅ Дозволено:\n• Вода\n• Курячий або овочевий бульйон (без твердих частин)\n• Трав\'яні чаї, чай або кава (без молока)\n• Прозрале желе\n• Соки без м\'якоті (не червоні/фіолетові)\n\n❌ Заборонено:\n• Молоко та молочні продукти\n• Алкоголь\n• Червоні або фіолетові рідини', icon: '🥤', color: '#4db8a8' },
      { title: 'Плейнвю® — Ваша підготовка', description: 'Плейнвю® — це призначений розчин для очищення кишківника.\n\n📦 Вміст набору:\n• 2 пакетики порошку (дози A та B)\n\n🧪 Приготування кожної дози:\n1. Розчиніть 1 пакетик у 500 мл води\n2. Добре перемішайте до повного розчинення\n3. Пийте по 250 мл кожні 15 хвилин\n\n⚠️ Не приймати натщесерце', icon: '💊', color: '#c9974a' },
      { title: '1-а доза Плейнвю®', description: '📅 Ввечері напередодні колоноскопії:\n\n🕔 Між 17:00 та 20:00:\n1. Приготуйте розчин із першого пакетика\n2. Пийте по 250 мл кожні 15 хвилин\n3. Після цього випийте багато води\n\n💡 Поради:\n• Додайте лимонний сік для покращення смаку\n• Пийте холодним для полегшення прийому\n• Залишайтесь поруч з туалетом\n• Послаблюючий ефект через 30–60 хвилин', icon: '🌅', color: '#e8a84a' },
      { title: 'Медикаменти', description: '• Призупинити прийом Аспірину або інших інгібіторів агрегації тромбоцитів, таких як Adiro®, Iscover®, Disgren®, Tiklid®, Plavix®, за 3-8 днів до обстеження – проконсультуйтесь з лікарем при сумнівах.\n• У разі прийому Sintrom® або іншого антикоагулянту (Xarelto®, Pradaxa®...), проконсультуйтесь з лікарем для оцінки його відміни або заміни.\n• При серцевій патології: Принесіть електрокардіограму, ехокардіограму та вказівки вашого кардіолога. ПОВІДОМТЕ, ЯКЩО ПОТРІБНА АНТИБІОТИКОПРОФІЛАКТИКА.\n• Пероральне залізо, відмінити за 7 днів до колоноскопії.\n• НЕМАЄ необхідності відміняти інші ліки – приймати до 12 годин до тесту.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2-а доза Плейнвю®', description: '📅 Вранці в день колоноскопії:\n\n🕔 Мінімум за 4 години до процедури:\n1. Приготуйте розчин із другого пакетика\n2. Пийте по 250 мл кожні 15 хвилин\n3. Закінчіть пити мінімум за 2 години до колоноскопії\n\n⚠️ Дуже важливо:\n• Не їжте нічого після другої дози\n• Тільки вода до 2 годин до процедури\n• Прийти чистим та натщесерце', icon: '🌙', color: '#2d6fad' },
      { title: 'Важливо', description: '• Не пийте алкоголь, молоко або будь-що червоного чи фіолетового кольору (наприклад, ягідний сік) або інші напої з м\'якоттю.\n• Не їжте під час прийому Pleinvue® і до закінчення клінічної процедури.\n• Ви не зможете керувати автомобілем в день колоноскопії або керувати небезпечними механізмами.\n• ПРИНЕСІТЬ ПІДПИСАНІ ЗГОДИ НА КОЛОНОСКОПІЮ ТА СЕДАЦІЮ.\n• Приходьте на обстеження у супроводі людини, яка зможе вести машину або допомогти вам повернутися додому.\n• Існує ймовірність того, що у разі терапевтичних втручань, таких як видалення поліпів, вам доведеться скасувати свої плани на наступний день.', icon: '⚠️', color: '#d97706' },
      { title: 'День колоноскопії', description: '📋 Контрольний список на день процедури:\n\n✅ Прийти натщесерце (нічого не їсти/пити 2г до)\n✅ Взяти документ, що посвідчує особу\n✅ Взяти підписані згоди\n✅ Прийти з супроводжуючим (водіння ЗАБОРОНЕНО)\n✅ Взяти попередні медичні висновки\n✅ Взяти список поточних ліків\n✅ Зручний, вільний одяг\n\n⏱️ Приблизна тривалість: 30–60 хвилин\n🏥 Загальний час у центрі: 2–3 години', icon: '🏥', color: '#0d4f4a' },
      { title: 'Др. Нардуллі', description: '👨‍⚕️ Ваш лікар доступний для будь-яких запитань.\n\nЯкщо у вас є питання щодо підготовки:\n\n📞 Зв\'яжіться з клінікою до процедури\n\n✅ Ви ознайомились з усією інформацією про підготовку.\n\nПам\'ятайте:\n• Дотримуватись вказаної дієти\n• Приймати Плейнвю® згідно з інструкцією\n• Прийти з супроводом у день процедури\n• Взяти необхідні документи\n\nУдачі на колоноскопії!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'За три дні до колоноскопії дотримуйтесь дієти без клітковини. Можна їсти білий хліб, білий рис, пасту, м\'ясо — курку, яловичину або свинину, рибу, яйця та молочні продукти. Необхідно повністю виключити овочі, фрукти, бобові, горіхи та цільнозернові продукти.',
      'Короткий зміст вашої підготовки. За три дні: дієта без клітковини. Напередодні: тільки прозорі рідини і Плейнвю. У день колоноскопії: прийти натщесерце у медичний центр.',
      'Пам\'ятайте, що протягом трьох днів до процедури потрібно повністю виключити овочі, салати, фрукти, соки з м\'якоттю, бобові, горіхи, цільнозерновий хліб та крупи. При сумнівах щодо продукту краще його уникнути.',
      'Напередодні колоноскопії можна вживати тільки прозорі рідини: воду, бульйон без твердих частин, трав\'яні чаї, чай або каву без молока, прозоре желе та соки без м\'якоті, які не є червоними та не фіолетовими. Молоко, алкоголь і червоні або фіолетові рідини заборонені.',
      'Плейнвю — це призначений розчин для очищення кишківника. Він містить два пакетики. Для приготування кожної дози розчиніть один пакетик у п\'ятистах мілілітрах води, добре перемішайте і пийте по двісті п\'ятдесят мілілітрів кожні п\'ятнадцять хвилин. Не приймайте Плейнвю натщесерце.',
      'Ввечері напередодні колоноскопії, між сімнадцятою та двадцятою годинами, приготуйте розчин із першого пакетика і повільно випийте його. Можна додати лимонний сік для покращення смаку. Пийте холодним. Послаблюючий ефект почнеться через тридцять-шістдесят хвилин. Залишайтесь поруч з туалетом.',
      'Медикаменти. Ви повинні призупинити прийом Аспірину або інших інгібіторів агрегації тромбоцитів за три-вісім днів до обстеження. Проконсультуйтесь з лікарем при сумнівах. У разі прийому антикоагулянтів — проконсультуйтесь з лікарем. При серцевій патології принесіть електрокардіограму та вказівки кардіолога.',
      'Вранці в день колоноскопії, мінімум за чотири години до процедури, приготуйте розчин із другого пакетика і випийте його. Закінчіть пити мінімум за дві години до процедури. Не їжте нічого після другої дози. Тільки вода до двох годин до процедури.',
      'Важливо. Не пийте алкоголь, молоко або будь-що червоного чи фіолетового кольору, наприклад ягідний сік, або інші напої з м\'якоттю. Не їжте під час прийому Плейнвю і до закінчення процедури. Ви не зможете керувати автомобілем у день колоноскопії. Принесіть підписані згоди на колоноскопію та седацію. Приходьте з супроводжуючим.',
      'У день колоноскопії приходьте натщесерце, візьміть документ, що посвідчує особу, та підписані згоди, а також приходьте з супроводжуючим, оскільки водіння буде заборонено. Візьміть попередні медичні висновки та список ліків. Приблизна тривалість — тридцять-шістдесят хвилин, загальний час у центрі — дві-три години.',
      'Ви ознайомились з усією інформацією про підготовку. Пам\'ятайте: дотримуйтесь вказаної дієти, приймайте Плейнвю згідно з інструкцією, приходьте з супроводом у день процедури та беріть необхідні документи. Доктор Нардуллі та його команда до ваших послуг. Удачі на колоноскопії!',
    ],
  },
  zh: {
    langName: '中文', flag: '🇨🇳', dir: 'ltr',
    appTitle: '结肠镜检查准备',
    appSubtitle: '分步指南',
    doctorLabel: '纳尔杜利医生',
    startBtn: '开始',
    nextBtn: '下一步',
    prevBtn: '上一步',
    audioBtn: '收听',
    audioStop: '停止',
    audioLoading: '加载中...',
    stepOf: (c, t) => `第 ${c} 步，共 ${t} 步`,
    screens: [
      { title: '低纤维饮食', description: '结肠镜检查前3天遵循低纤维饮食：\n• 白面包、白米饭、意面\n• 肉类：鸡肉、火鸡、小牛肉、猪肉\n• 鱼类和海鲜\n• 鸡蛋\n• 乳制品（牛奶、原味酸奶、奶酪）\n• 无果肉果汁\n• 水、花草茶、咖啡、茶\n\n❌ 避免：蔬菜、水果、豆类、坚果、全谷物', icon: '🥗', color: '#2db5a0' },
      { title: '总体准备', description: '完整准备的摘要：\n\n📅 提前3天：低纤维饮食\n📅 前一天：只喝清液 + 服用Pleinvue®\n📅 检查当天：空腹前往诊所\n\n严格遵照所有说明，确保结肠镜检查成功。', icon: '📋', color: '#1a7a6e' },
      { title: '低纤维饮食', description: '在之前的3天里，完全避免：\n\n❌ 蔬菜和沙拉\n❌ 水果（包括含果肉的果汁）\n❌ 豆类（扁豆、鹰嘴豆、豆子）\n❌ 坚果\n❌ 全麦面包或谷物\n❌ 糙米\n\n✅ 如对某种食物有疑问，最好避免食用。', icon: '🥗', color: '#2db5a0' },
      { title: '清流质饮食', description: '结肠镜检查前一天只能喝清流质：\n\n✅ 允许：\n• 水\n• 鸡汤或蔬菜汤（无固体）\n• 花草茶、茶或咖啡（不加牛奶）\n• 清澈明胶\n• 无果肉果汁（非红色或紫色）\n\n❌ 禁止：\n• 牛奶和乳制品\n• 酒精\n• 红色或紫色液体', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — 您的准备', description: 'Pleinvue® 是处方肠道清洁液。\n\n📦 套装内容：\n• 2袋粉末（剂量A和B）\n\n🧪 每剂准备方法：\n1. 将1袋溶于500毫升水中\n2. 充分搅拌至完全溶解\n3. 每15分钟喝250毫升\n\n⚠️ 不得空腹服用', icon: '💊', color: '#c9974a' },
      { title: 'Pleinvue®第1剂', description: '📅 结肠镜检查前一天下午/晚上：\n\n🕔 下午5点至8点之间：\n1. 用第一袋准备溶液\n2. 每15分钟喝250毫升\n3. 之后多喝水\n\n💡 建议：\n• 加柠檬汁改善口味\n• 冷喝更易入口\n• 保持靠近卫生间\n• 30-60分钟后产生泻药效果', icon: '🌅', color: '#e8a84a' },
      { title: '药物', description: '• 检查前3至8天暂停服用阿司匹林或其他血小板聚集抑制剂，如Adiro®、Iscover®、Disgren®、Tiklid®、Plavix® – 如有疑问，请咨询您的医生。\n• 如果服用Sintrom®或其他抗凝剂（Xarelto®、Pradaxa®...），请咨询您的医生以评估其暂停或替代。\n• 如果您患有心脏病：请携带您的心电图、超声心动图和心脏病专家的指示。如果需要抗生素预防，请告知。\n• 口服铁剂，在结肠镜检查前7天暂停。\n• 不需要暂停其他药物 – 可以在检查前12小时服用。', icon: '⚕️', color: '#1a7a6e' },
      { title: 'Pleinvue®第2剂', description: '📅 结肠镜检查当天早上：\n\n🕔 至少在检查前4小时：\n1. 用第二袋准备溶液\n2. 每15分钟喝250毫升\n3. 至少在结肠镜检查前2小时喝完\n\n⚠️ 非常重要：\n• 喝完第二剂后不要吃任何东西\n• 检查前2小时只能喝水\n• 空腹前往诊所', icon: '🌙', color: '#2d6fad' },
      { title: '重要', description: '• 不要饮酒、牛奶或任何红色或紫色的东西（例如浆果汁）或其他含有果肉的饮料。\n• 服用Pleinvue®期间直到临床程序结束后不要进食。\n• 结肠镜检查当天您将无法驾驶或操作危险机械。\n• 携带签署的结肠镜检查和镇静同意书。\n• 在可以驾驶或协助您回家的人的陪同下进行检查。\n• 如果进行治疗性干预（如息肉切除），您可能需要取消第二天的承诺，或者您可能需要留院观察24小时（这种情况很少需要）。', icon: '⚠️', color: '#d97706' },
      { title: '结肠镜检查当天', description: '📋 检查当天的清单：\n\n✅ 空腹前往（检查前2小时不进食/饮水）\n✅ 携带身份证件\n✅ 携带已签署的同意书\n✅ 需要陪同（不能驾车）\n✅ 携带之前的医疗报告\n✅ 携带当前药物清单\n✅ 穿着舒适宽松的衣服\n\n⏱️ 大约时长：30-60分钟\n🏥 在诊所的总时间：2-3小时', icon: '🏥', color: '#0d4f4a' },
      { title: '纳尔杜利医生', description: '👨‍⚕️ 您的医生可以回答任何问题。\n\n如果您对准备有疑问：\n\n📞 在检查前联系诊所\n\n✅ 您已完成所有准备信息。\n\n请记住：\n• 遵循指定的饮食\n• 按照说明服用Pleinvue®\n• 检查当天需要陪同\n• 携带所需文件\n\n祝您结肠镜检查顺利！', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      '在结肠镜检查前三天，遵循低纤维饮食。您可以吃白面包、白米饭、意面、鸡肉或牛肉等肉类、鱼类、鸡蛋和乳制品。必须完全避免蔬菜、水果、豆类、坚果和全谷物。',
      '以下是您准备的摘要。提前三天：低纤维饮食。前一天：只喝清液并服用Pleinvue。检查当天：空腹前往医疗中心。',
      '请记住，在前三天里，必须完全避免蔬菜、沙拉、水果、含果肉的果汁、豆类、坚果、全麦面包和谷物。如果对某种食物有疑问，最好避免食用。',
      '结肠镜检查前一天只能喝清流质：水、不含固体的汤、花草茶、不加牛奶的茶或咖啡、清澈明胶以及不是红色或紫色的无果肉果汁。牛奶、酒精以及红色或紫色液体被禁止。',
      'Pleinvue是处方肠道清洁液，含两袋粉末。准备每剂时，将一袋溶于五百毫升水中，充分搅拌，每十五分钟喝二百五十毫升。不得空腹服用Pleinvue。',
      '结肠镜检查前一天下午或晚上，在下午五点到八点之间，用第一袋准备溶液并慢慢喝下。可以加柠檬汁改善口味。冷喝更易入口。三十到六十分钟后产生泻药效果。保持靠近卫生间。',
      '药物。在检查前三至八天暂停服用阿司匹林或其他血小板聚集抑制剂。如有疑问，请咨询医生。如果服用抗凝剂，请咨询医生。如果患有心脏病，请携带心电图和心脏病专家的指示。',
      '结肠镜检查当天早上，至少在检查前四小时，用第二袋准备溶液并喝下。至少在检查前两小时喝完。喝完第二剂后不要吃任何东西。只能喝水到检查前两小时。',
      '重要提示。不要饮酒、牛奶或任何红色或紫色的东西，如浆果汁，或其他含有果肉的饮料。服用Pleinvue期间直到程序结束后不要进食。当天无法驾车。记得携带签署的同意书。在能驾驶或协助您回家的人陪同下前往。',
      '检查当天，空腹前往，携带身份证件和已签署的同意书，并需要陪同，因为无法驾车。还要携带之前的医疗报告和药物清单。检查大约需要三十到六十分钟，在诊所的总时间为两到三小时。',
      '您已完成所有准备信息。请记住遵循指定的饮食，按照说明服用Pleinvue，检查当天需要陪同，并携带所需文件。纳尔杜利医生和他的团队随时为您服务。祝您结肠镜检查顺利！',
    ],
  },
  sv: {
    langName: 'Svenska', flag: '🇸🇪', dir: 'ltr',
    appTitle: 'Förberedelse för Koloskopi',
    appSubtitle: 'Steg-för-steg guide',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Börja',
    nextBtn: 'Nästa',
    prevBtn: 'Föregående',
    audioBtn: 'Lyssna',
    audioStop: 'Stopp',
    audioLoading: 'Laddar...',
    stepOf: (c, t) => `Steg ${c} av ${t}`,
    screens: [
      { title: 'Fiberfattig kost', description: '3 dagar före koloskopin, fiberfattig kost:\n• Vitt bröd, vitt ris, pasta\n• Kött: kyckling, kalkon, kalv, fläsk\n• Fisk och skaldjur\n• Ägg\n• Mejeriprodukter\n• Juice utan fruktkött\n• Vatten, örtteer, kaffe, te\n\n❌ Undvik: grönsaker, frukt, baljväxter, nötter, fullkorn', icon: '🥗', color: '#2db5a0' },
      { title: 'Allmän förberedelse', description: 'Sammanfattning av hela förberedelsen:\n\n📅 3 dagar innan: Fiberfattig kost\n📅 Dagen innan: Bara klara vätskor + Pleinvue®\n📅 Dag för koloskopin: Fastande, åk till kliniken\n\nFölj alla instruktioner noggrant.', icon: '📋', color: '#1a7a6e' },
      { title: 'Fiberfattig kost', description: 'Under de 3 föregående dagarna, undvik helt:\n\n❌ Grönsaker och sallader\n❌ Frukt (inklusive juice med fruktkött)\n❌ Baljväxter (linser, kikärtor, bönor)\n❌ Nötter\n❌ Fullkornsbröd eller spannmål\n❌ Brunt ris\n\n✅ Vid osäkerhet om en mat, undvik den.', icon: '🥗', color: '#2db5a0' },
      { title: 'Klar vätskediet', description: 'Dagen innan koloskopin bara klara vätskor:\n\n✅ Tillåtet:\n• Vatten\n• Kyckling- eller grönsakssoppa (utan fasta delar)\n• Örtteer, te eller kaffe (utan mjölk)\n• Klar gelatin\n• Juice utan fruktkött (inte röd/lila)\n\n❌ Förbjudet:\n• Mjölk och mejeriprodukter\n• Alkohol\n• Röda eller lila vätskor', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Din förberedelse', description: 'Pleinvue® är den förskrivna tarmrengöringslösningen.\n\n📦 Kit-innehåll:\n• 2 pulverpåsar (doserna A och B)\n\n🧪 Beredning av varje dos:\n1. Lös 1 påse i 500 ml vatten\n2. Rör om tills det är helt upplöst\n3. Drick 250 ml var 15:e minut\n\n⚠️ Ta inte på tom mage', icon: '💊', color: '#c9974a' },
      { title: '1:a dos Pleinvue®', description: '📅 Eftermiddagen/kvällen innan koloskopin:\n\n🕔 Mellan 17:00 och 20:00:\n1. Bered lösningen med det första paketet\n2. Drick 250 ml var 15:e minut\n3. Drick rikligt med vatten efteråt\n\n💡 Tips:\n• Tillsätt citronsaft för att förbättra smaken\n• Drick kallt för lättare intag\n• Håll dig nära ett badrum\n• Laxerande effekt på 30–60 minuter', icon: '🌅', color: '#e8a84a' },
      { title: 'Läkemedel', description: '• Avbryt Aspirin eller andra trombocytaggregationshämmare som Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® mellan 3 och 8 dagar före undersökningen – rådfråga din läkare om du är osäker.\n• Om du tar Sintrom® eller annat antikoagulantia (Xarelto®, Pradaxa®...) måste du rådfråga din läkare för att bedöma om det ska sättas ut eller bytas ut.\n• Vid hjärtsjukdom: Ta med ditt elektrokardiogram, ekokardiogram och din kardiologs anvisningar. MEDDELA OM ANTIBIOTIKAPROFYLAX KRÄVS.\n• Oralt järn, avbryt 7 dagar före koloskopin.\n• Det är INTE nödvändigt att avbryta andra mediciner – ta upp till 12 timmar före testet.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2:a dos Pleinvue®', description: '📅 Morgonen för koloskopin:\n\n🕔 Minst 4 timmar före ingreppet:\n1. Bered lösningen med det andra paketet\n2. Drick 250 ml var 15:e minut\n3. Sluta dricka minst 2 timmar före koloskopin\n\n⚠️ Mycket viktigt:\n• Ät ingenting efter den andra dosen\n• Bara vatten tills 2 timmar före\n• Anländer ren och fastande', icon: '🌙', color: '#2d6fad' },
      { title: 'Viktigt', description: '• Drick inte alkohol, mjölk eller något rött eller lila (t.ex. bärjuice) eller andra drycker som innehåller fruktkött.\n• Ät inte medan du tar Pleinvue® och förrän efter det kliniska ingreppet.\n• Du kommer inte att kunna köra bil på dagen för koloskopin eller använda farliga maskiner.\n• TA MED DE UNDERTECKNADE SAMTYCKENA FÖR KOLOSKOPI OCH SEDERING.\n• Kom i sällskap till undersökningen med någon som kan köra eller hjälpa dig på hemresan.\n• Det finns en möjlighet att du vid terapeutiska ingrepp, såsom borttagning av polyper, kan behöva ställa in dina åtaganden nästa dag.', icon: '⚠️', color: '#d97706' },
      { title: 'Dagen för koloskopin', description: '📋 Checklista för ingreppsdagen:\n\n✅ Anländ fastande (inget ätande/drickande 2 tim innan)\n✅ Ta med legitimation\n✅ Ta med undertecknade samtycken\n✅ Kom i sällskap (du KAN INTE köra)\n✅ Ta med tidigare medicinska rapporter\n✅ Ta med lista över aktuella mediciner\n✅ Bekväma, lösa kläder\n\n⏱️ Ungefärlig varaktighet: 30–60 minuter\n🏥 Total tid på kliniken: 2–3 timmar', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Din läkare är tillgänglig för alla frågor.\n\nOm du har frågor om förberedelsen:\n\n📞 Kontakta kliniken före ingreppet\n\n✅ Du har slutfört all förberedelseinformation.\n\nKom ihåg:\n• Följ den angivna kosten\n• Ta Pleinvue® enligt instruktioner\n• Kom i sällskap ingreppsdagen\n• Ta med de begärda dokumenten\n\nLycka till med din koloskopi!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Tre dagar före koloskopin, följ en fiberfattig kost. Du kan äta vitt bröd, vitt ris, pasta, kött som kyckling eller nötkött, fisk, ägg och mejeriprodukter. Du måste helt undvika grönsaker, frukt, baljväxter, nötter och fullkornsprodukter.',
      'Här är sammanfattningen av din förberedelse. Tre dagar innan: fiberfattig kost. Dagen innan: bara klara vätskor och Pleinvue. Koloskopin dag: anländ fastande till det medicinska centret.',
      'Kom ihåg att under de tre dagarna innan måste du helt undvika grönsaker, sallader, frukt, juice med fruktkött, baljväxter, nötter, fullkornsbröd och spannmål. Vid osäkerhet om en mat är det bättre att undvika den.',
      'Dagen innan koloskopin får du bara ha klara vätskor: vatten, soppa utan fasta delar, örtteer, te eller kaffe utan mjölk, klar gelatin och juice utan fruktkött som inte är röd eller lila. Mjölk, alkohol och röda eller lila vätskor är förbjudna.',
      'Pleinvue är den förskrivna tarmrengöringslösningen. Den innehåller två påsar. För att bereda varje dos, lös en påse i femhundra milliliter vatten, rör om och drick tvåhundrafemtio milliliter var femtonde minut. Ta inte Pleinvue på tom mage.',
      'Eftermiddagen eller kvällen innan koloskopin, mellan sjutton och tjugo, bered lösningen med den första påsen och drick den långsamt. Du kan tillsätta citronsaft för att förbättra smaken. Drick kallt. Laxerande effekt börjar om trettio till sextio minuter. Håll dig nära ett badrum.',
      'Läkemedel. Du måste avbryta Aspirin eller andra trombocytaggregationshämmare mellan tre och åtta dagar före undersökningen. Rådfråga din läkare om du är osäker. Om du tar antikoagulantia, rådfråga din läkare. Vid hjärtsjukdom, ta med elektrokardiogram och kardiologs anvisningar.',
      'Morgonen för koloskopin, minst fyra timmar före ingreppet, bered lösningen med den andra påsen och drick den. Sluta dricka minst två timmar före ingreppet. Ät ingenting efter den andra dosen. Bara vatten tills två timmar före.',
      'Viktigt. Drick inte alkohol, mjölk eller något rött eller lila, såsom bärjuice, eller andra drycker som innehåller fruktkött. Ät inte medan du tar Pleinvue och förrän efter ingreppet. Du kommer inte att kunna köra bil på koloskopidagen. Kom ihåg att ta med de undertecknade samtyckena. Kom i sällskap.',
      'Dagen för koloskopin, anländ fastande, ta med legitimation och undertecknade samtycken, och kom i sällskap eftersom du inte kommer att kunna köra. Ta också med tidigare medicinska rapporter och din medicineringslista. Ungefärlig varaktighet är trettio till sextio minuter, och total tid på kliniken är två till tre timmar.',
      'Du har slutfört all förberedelseinformation. Kom ihåg att följa den angivna kosten, ta Pleinvue enligt instruktioner, kom i sällskap ingreppsdagen och ta med de begärda dokumenten. Doktor Nardulli och hans team är till din tjänst. Lycka till med din koloskopi!',
    ],
  },
  ar: {
    langName: 'العربية', flag: '🇸🇦', dir: 'rtl',
    appTitle: 'التحضير لتنظير القولون',
    appSubtitle: 'دليل خطوة بخطوة',
    doctorLabel: 'د. ناردولي',
    startBtn: 'ابدأ',
    nextBtn: 'التالي',
    prevBtn: 'السابق',
    audioBtn: 'استمع',
    audioStop: 'إيقاف',
    audioLoading: 'جارٍ التحميل...',
    stepOf: (c, t) => `الخطوة ${c} من ${t}`,
    screens: [
      { title: 'نظام غذائي خالٍ من الألياف', description: 'قبل 3 أيام من تنظير القولون اتبع نظامًا خاليًا من الألياف:\n• خبز أبيض، أرز أبيض، معكرونة\n• اللحوم: دجاج، ديك رومي، لحم عجل، لحم خنزير\n• السمك والمأكولات البحرية\n• البيض\n• منتجات الألبان (حليب، زبادي طبيعي، جبن)\n• عصائر بدون لب\n• ماء، شاي أعشاب، قهوة، شاي\n\n❌ تجنب: خضروات، فاكهة، بقوليات، مكسرات، حبوب كاملة', icon: '🥗', color: '#2db5a0' },
      { title: 'الإعداد العام', description: 'ملخص الإعداد الكامل:\n\n📅 قبل 3 أيام: نظام غذائي خالٍ من الألياف\n📅 اليوم السابق: سوائل صافية فقط + تناول Pleinvue®\n📅 يوم تنظير القولون: صائمًا، اذهب إلى المركز\n\nاتبع جميع التعليمات بصرامة لضمان نجاح تنظير القولون.', icon: '📋', color: '#1a7a6e' },
      { title: 'نظام غذائي خالٍ من الألياف', description: 'خلال الأيام الثلاثة السابقة، تجنب تمامًا:\n\n❌ الخضروات والسلطات\n❌ الفاكهة (بما في ذلك العصائر ذات اللب)\n❌ البقوليات (عدس، حمص، فاصوليا)\n❌ المكسرات\n❌ الخبز الكامل أو الحبوب\n❌ الأرز البني\n\n✅ إذا كنت في شك حول طعام ما، فمن الأفضل تجنبه.', icon: '🥗', color: '#2db5a0' },
      { title: 'نظام السوائل الصافية', description: 'اليوم قبل تنظير القولون، سوائل صافية فقط:\n\n✅ مسموح:\n• ماء\n• مرق دجاج أو خضروات (بدون مواد صلبة)\n• شاي الأعشاب، شاي أو قهوة (بدون حليب)\n• جيلاتين شفاف\n• عصائر بدون لب (ليست حمراء/بنفسجية)\n\n❌ محظور:\n• الحليب ومنتجات الألبان\n• الكحول\n• السوائل الحمراء أو البنفسجية', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — تحضيرك', description: 'Pleinvue® هو محلول تنظيف الأمعاء الموصوف.\n\n📦 محتويات العبوة:\n• 2 أكياس بودرة (الجرعة A والجرعة B)\n\n🧪 تحضير كل جرعة:\n1. أذب كيسًا واحدًا في 500 مل ماء\n2. حرك جيدًا حتى الذوبان الكامل\n3. اشرب 250 مل كل 15 دقيقة\n\n⚠️ لا تتناوله على معدة فارغة', icon: '💊', color: '#c9974a' },
      { title: 'الجرعة الأولى من Pleinvue®', description: '📅 بعد الظهر/مساء اليوم السابق لتنظير القولون:\n\n🕔 بين الساعة 17:00 و20:00:\n1. حضّر المحلول بالكيس الأول\n2. اشرب 250 مل كل 15 دقيقة\n3. اشرب ماءً كثيرًا بعد ذلك\n\n💡 نصائح:\n• أضف عصير ليمون لتحسين الطعم\n• اشربه باردًا لتسهيل الاستهلاك\n• ابق قريبًا من الحمام\n• تأثير مسهل بعد 30-60 دقيقة', icon: '🌅', color: '#e8a84a' },
      { title: 'الأدوية', description: '• أوقف الأسبرين أو مثبطات تراكم الصفائح الدموية الأخرى مثل Adiro®، Iscover®، Disgren®، Tiklid®، Plavix® بين 3 و 8 أيام قبل الفحص - استشر طبيبك إذا كان لديك شك.\n• في حالة تناول Sintrom® أو مضاد تخثر آخر (Xarelto®، Pradaxa®...) يجب استشارة طبيبك لتقييم إيقافه أو استبداله.\n• في حالة الإصابة بأمراض القلب: أحضر مخطط كهربية القلب، مخطط صدى القلب وتعليمات طبيب القلب الخاص بك. أبلغ إذا كانت الوقاية بالمضادات الحيوية مطلوبة.\n• الحديد الفموي، أوقفه قبل 7 أيام من تنظير القولون.\n• ليس من الضروري إيقاف الأدوية الأخرى - تناولها حتى 12 ساعة قبل الاختبار.', icon: '⚕️', color: '#1a7a6e' },
      { title: 'الجرعة الثانية من Pleinvue®', description: '📅 صباح يوم تنظير القولون:\n\n🕔 على الأقل 4 ساعات قبل الإجراء:\n1. حضّر المحلول بالكيس الثاني\n2. اشرب 250 مل كل 15 دقيقة\n3. أنهِ الشرب قبل ساعتين على الأقل من تنظير القولون\n\n⚠️ مهم جداً:\n• لا تأكل شيئًا بعد الجرعة الثانية\n• ماء فقط حتى ساعتين قبل الإجراء\n• أتِ نظيفًا وصائمًا', icon: '🌙', color: '#2d6fad' },
      { title: 'هام', description: '• لا تشرب الكحول، الحليب، أو أي شيء أحمر أو أرجواني (على سبيل المثال، عصير التوت) أو المشروبات الأخرى التي تحتوي على اللب.\n• لا تأكل أثناء تناول Pleinvue® وحتى بعد الإجراء السريري.\n• لن تتمكن من القيادة في يوم تنظير القولون أو تشغيل الآلات الخطرة.\n• أحضر موافقات تنظير القولون والتخدير الموقعة.\n• تعال برفقة شخص إلى الفحص يمكنه القيادة أو مساعدتك في عودتك إلى المنزل.\n• هناك احتمال أنه في حالة التدخلات العلاجية، مثل إزالة السلائل، قد تحتاج إلى إلغاء التزاماتك في اليوم التالي.', icon: '⚠️', color: '#d97706' },
      { title: 'يوم تنظير القولون', description: '📋 قائمة التحقق ليوم الإجراء:\n\n✅ الحضور صائمًا (لا طعام/شراب قبل ساعتين)\n✅ إحضار وثيقة هوية\n✅ إحضار نماذج الموافقة الموقعة\n✅ المجيء برفقة شخص (لا يمكنك القيادة)\n✅ إحضار التقارير الطبية السابقة\n✅ إحضار قائمة الأدوية الحالية\n✅ ملابس مريحة وفضفاضة\n\n⏱️ المدة التقريبية: 30-60 دقيقة\n🏥 الوقت الإجمالي في المركز: 2-3 ساعات', icon: '🏥', color: '#0d4f4a' },
      { title: 'د. ناردولي', description: '👨‍⚕️ طبيبك متاح لأي استفسارات.\n\nإذا كان لديك شكوك حول التحضير:\n\n📞 اتصل بالعيادة قبل الإجراء\n\n✅ لقد أكملت جميع معلومات التحضير.\n\nتذكر:\n• اتباع النظام الغذائي المحدد\n• تناول Pleinvue® وفق التعليمات\n• المجيء برفقة شخص يوم الإجراء\n• إحضار الوثائق المطلوبة\n\nحظ سعيد في تنظير القولون!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'قبل ثلاثة أيام من تنظير القولون، اتبع نظامًا غذائيًا خاليًا من الألياف. يمكنك تناول الخبز الأبيض والأرز الأبيض والمعكرونة واللحوم كالدجاج أو اللحم البقري والسمك والبيض ومنتجات الألبان. يجب تجنب الخضروات والفاكهة والبقوليات والمكسرات والحبوب الكاملة تمامًا.',
      'إليك ملخص التحضير. قبل ثلاثة أيام: نظام غذائي خالٍ من الألياف. اليوم السابق: سوائل صافية فقط وPleinvue. يوم تنظير القولون: الحضور صائمًا إلى المركز الطبي.',
      'تذكر أنه خلال الأيام الثلاثة السابقة يجب تجنب الخضروات والسلطات والفاكهة والعصائر ذات اللب والبقوليات والمكسرات والخبز الكامل والحبوب تمامًا. إذا كنت في شك حول طعام ما، فمن الأفضل تجنبه.',
      'اليوم قبل تنظير القولون يمكنك فقط تناول السوائل الصافية: الماء، المرق بدون مواد صلبة، شاي الأعشاب، الشاي أو القهوة بدون حليب، الجيلاتين الشفاف، والعصائر بدون لب التي ليست حمراء أو بنفسجية. الحليب والكحول والسوائل الحمراء أو البنفسجية محظورة.',
      'Pleinvue هو محلول تنظيف الأمعاء الموصوف، ويحتوي على كيسين. لتحضير كل جرعة، أذب كيسًا في خمسمائة مليلتر من الماء، وحرك جيدًا واشرب مئتين وخمسين مليلترًا كل خمس عشرة دقيقة. لا تتناول Pleinvue على معدة فارغة.',
      'بعد الظهر أو مساء اليوم السابق لتنظير القولون، بين الساعة السابعة عشرة والعشرين، حضّر المحلول بالكيس الأول واشربه ببطء. يمكنك إضافة عصير ليمون لتحسين الطعم. اشربه باردًا. يبدأ التأثير المسهل بعد ثلاثين إلى ستين دقيقة. ابقَ قريبًا من الحمام.',
      'الأدوية. يجب إيقاف الأسبرين أو مثبطات تراكم الصفائح الدموية الأخرى بين ثلاثة وثمانية أيام قبل الفحص. استشر طبيبك إذا كان لديك شك. في حالة تناول مضادات التخثر، استشر طبيبك. في حالة الإصابة بأمراض القلب، أحضر مخطط كهربية القلب وتعليمات طبيب القلب.',
      'صباح يوم تنظير القولون، قبل الإجراء بأربع ساعات على الأقل، حضّر المحلول بالكيس الثاني واشربه. أنهِ الشرب قبل ساعتين على الأقل من الإجراء. لا تأكل شيئًا بعد الجرعة الثانية. ماء فقط حتى ساعتين قبل الإجراء.',
      'هام. لا تشرب الكحول أو الحليب أو أي شيء أحمر أو أرجواني كعصير التوت أو المشروبات الأخرى التي تحتوي على اللب. لا تأكل أثناء تناول Pleinvue وحتى بعد الإجراء. لن تتمكن من القيادة يوم تنظير القولون. تذكر إحضار موافقات تنظير القولون والتخدير الموقعة. تعال برفقة شخص يمكنه القيادة.',
      'في يوم تنظير القولون، احضر صائمًا وأحضر وثيقة هويتك ونماذج الموافقة الموقعة، وتعال برفقة شخص لأنه لن يُسمح لك بالقيادة. أحضر أيضًا التقارير الطبية السابقة وقائمة الأدوية. المدة التقريبية ثلاثون إلى ستون دقيقة، والوقت الإجمالي في المركز ساعتان إلى ثلاث ساعات.',
      'لقد أكملت جميع معلومات التحضير. تذكر اتباع النظام الغذائي المحدد وتناول Pleinvue وفق التعليمات والمجيء برفقة شخص يوم الإجراء وإحضار الوثائق المطلوبة. الدكتور ناردولي وفريقه في خدمتك. حظ سعيد في تنظير القولون!',
    ],
  },
  no: {
    langName: 'Norsk', flag: '🇳🇴', dir: 'ltr',
    appTitle: 'Forberedelse til Koloskopi',
    appSubtitle: 'Steg-for-steg guide',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Start',
    nextBtn: 'Neste',
    prevBtn: 'Forrige',
    audioBtn: 'Lytt',
    audioStop: 'Stopp',
    audioLoading: 'Laster...',
    stepOf: (c, t) => `Trinn ${c} av ${t}`,
    screens: [
      { title: 'Fiberfattig kost', description: '3 dager før koloskopien, fiberfattig kost:\n• Hvitt brød, hvit ris, pasta\n• Kjøtt: kylling, kalkun, kalv, svin\n• Fisk og sjømat\n• Egg\n• Meieriprodukter\n• Juice uten fruktkjøtt\n• Vann, urteter, kaffe, te\n\n❌ Unngå: grønnsaker, frukt, belgfrukter, nøtter, fullkorn', icon: '🥗', color: '#2db5a0' },
      { title: 'Generell forberedelse', description: 'Oppsummering av hele forberedelsen:\n\n📅 3 dager før: Fiberfattig kost\n📅 Dagen før: Bare klare væsker + Pleinvue®\n📅 Dagen for koloskopi: Fastende, til klinikken\n\nFølg alle instruksjoner nøye.', icon: '📋', color: '#1a7a6e' },
      { title: 'Fiberfattig kost', description: 'I de 3 foregående dagene, unngå helt:\n\n❌ Grønnsaker og salater\n❌ Frukt (inkl. juice med fruktkjøtt)\n❌ Belgfrukter (linser, kikerter, bønner)\n❌ Nøtter\n❌ Fullkornsbrød eller korn\n❌ Brun ris\n\n✅ Ved usikkerhet om en matvare, unngå den.', icon: '🥗', color: '#2db5a0' },
      { title: 'Klar væskediett', description: 'Dagen før koloskopien bare klare væsker:\n\n✅ Tillatt:\n• Vann\n• Kylling- eller grønnsaksbuljong (uten faste deler)\n• Urteteer, te eller kaffe (uten melk)\n• Klar gelatin\n• Juice uten fruktkjøtt (ikke rød/lilla)\n\n❌ Forbudt:\n• Melk og meieriprodukter\n• Alkohol\n• Røde eller lilla væsker', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Din forberedelse', description: 'Pleinvue® er den foreskrevne tarmrensningsløsningen.\n\n📦 Kitinnhold:\n• 2 pulverposer (dosene A og B)\n\n🧪 Tilberedning av hver dose:\n1. Løs 1 pose i 500 ml vann\n2. Rør godt til det er helt oppløst\n3. Drikk 250 ml hvert 15. minutt\n\n⚠️ Ikke ta på tom mage', icon: '💊', color: '#c9974a' },
      { title: '1. dose Pleinvue®', description: '📅 Ettermiddag/kveld dagen før koloskopien:\n\n🕔 Mellom 17:00 og 20:00:\n1. Tilbered løsningen med den første posen\n2. Drikk 250 ml hvert 15. minutt\n3. Drikk mye vann etterpå\n\n💡 Tips:\n• Tilsett sitronsaft for bedre smak\n• Drikk kaldt for lettere inntak\n• Hold deg nær et toalett\n• Avføringseffekt på 30–60 minutter', icon: '🌅', color: '#e8a84a' },
      { title: 'Medisiner', description: '• Avbryt Aspirin eller andre platehemmere som Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® mellom 3 og 8 dager før undersøkelsen – kontakt legen din hvis du er i tvil.\n• Hvis du tar Sintrom® eller andre antikoagulantia (Xarelto®, Pradaxa®...), må du kontakte legen din for å vurdere om det skal seponeres eller byttes ut.\n• Ved hjertesykdom: Ta med EKG, ekkokardiogram og kardiologens instruksjoner. GI BESKJED HVIS ANTIBIOTIKAPROFYLAKSE ER NØDVENDIG.\n• Oralt jern, avbryt 7 dager før koloskopien.\n• Det er IKKE nødvendig å avbryte andre medisiner – ta inntil 12 timer før testen.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2. dose Pleinvue®', description: '📅 Morgenen for koloskopien:\n\n🕔 Minst 4 timer før inngrepet:\n1. Tilbered løsningen med den andre posen\n2. Drikk 250 ml hvert 15. minutt\n3. Slutt å drikke minst 2 timer før koloskopien\n\n⚠️ Meget viktig:\n• Ikke spis noe etter den andre dosen\n• Bare vann til 2 timer før\n• Møt opp ren og fastende', icon: '🌙', color: '#2d6fad' },
      { title: 'Viktig', description: '• Ikke drikk alkohol, melk eller noe rødt eller lila (f.eks. bærjuice) eller andre drikker som inneholder fruktkjøtt.\n• Ikke spis mens du tar Pleinvue® og før etter den kliniske prosedyren.\n• Du vil ikke kunne kjøre bil på dagen for koloskopien eller betjene farlige maskiner.\n• TA MED SIGNERT SAMTYKKE FOR KOLOSKOPI OG SEDASJON.\n• Kom i følge til undersøkelsen med noen som kan kjøre eller hjelpe deg på hjemreisen.\n• Det er en mulighet for at du ved terapeutiske inngrep, som fjerning av polypper, kan måtte avlyse avtalene dine neste dag.', icon: '⚠️', color: '#d97706' },
      { title: 'Dagen for koloskopien', description: '📋 Sjekkliste for inngrepsdagen:\n\n✅ Møt fastende (ingen mat/drikke 2 t. før)\n✅ Ta med legitimasjon\n✅ Ta med signerte samtykker\n✅ Kom i følge (du KAN IKKE kjøre)\n✅ Ta med tidligere medisinske rapporter\n✅ Ta med liste over aktuelle medisiner\n✅ Komfortable, løse klær\n\n⏱️ Omtrentlig varighet: 30–60 minutter\n🏥 Total tid på klinikken: 2–3 timer', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Din lege er tilgjengelig for alle spørsmål.\n\nHvis du har spørsmål om forberedelsen:\n\n📞 Kontakt klinikken før inngrepet\n\n✅ Du har fullført all forberedelseinformasjon.\n\nHusk:\n• Følg den angitte dietten\n• Ta Pleinvue® som instruert\n• Kom i følge inngrepsdagen\n• Ta med de nødvendige dokumentene\n\nLykke til med koloskopien!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Tre dager før koloskopien, følg en fiberfattig kost. Du kan spise hvitt brød, hvit ris, pasta, kjøtt som kylling eller storfekjøtt, fisk, egg og meieriprodukter. Du må helt unngå grønnsaker, frukt, belgfrukter, nøtter og fullkornsprodukter.',
      'Her er sammendraget av forberedelsen. Tre dager før: fiberfattig kost. Dagen før: bare klare væsker og Pleinvue. Koloskopidagen: møt fastende til det medisinske senteret.',
      'Husk at i de tre dagene før må du helt unngå grønnsaker, salater, frukt, juice med fruktkjøtt, belgfrukter, nøtter, fullkornsbrød og korn. Ved usikkerhet om en matvare er det bedre å unngå den.',
      'Dagen før koloskopien kan du bare ha klare væsker: vann, suppe uten faste deler, urteteer, te eller kaffe uten melk, klar gelatin og juice uten fruktkjøtt som ikke er rød eller lilla. Melk, alkohol og røde eller lilla væsker er forbudt.',
      'Pleinvue er den foreskrevne tarmrensningsløsningen. Den inneholder to poser. For å tilberede hver dose, løs en pose i femhundre milliliter vann, rør godt og drikk to hundre og femti milliliter hvert femtende minutt. Ta ikke Pleinvue på tom mage.',
      'Ettermiddagen eller kvelden før koloskopien, mellom sytten og tjue, tilbered løsningen med den første posen og drikk den sakte. Du kan tilsette sitronsaft for å forbedre smaken. Drikk kaldt. Avføringseffekt begynner om tretti til seksti minutter. Hold deg nær et toalett.',
      'Medisiner. Du må avbryte Aspirin eller andre platehemmere mellom tre og åtte dager før undersøkelsen. Kontakt legen din hvis du er i tvil. Hvis du tar antikoagulantia, kontakt legen. Ved hjertesykdom, ta med EKG og kardiologens instruksjoner.',
      'Morgenen for koloskopien, minst fire timer før inngrepet, tilbered løsningen med den andre posen og drikk den. Slutt å drikke minst to timer før inngrepet. Ikke spis noe etter den andre dosen. Bare vann til to timer før.',
      'Viktig. Ikke drikk alkohol, melk eller noe rødt eller lilla, som bærjuice, eller andre drikker som inneholder fruktkjøtt. Ikke spis mens du tar Pleinvue og før etter inngrepet. Du vil ikke kunne kjøre bil på koloskopidagen. Husk å ta med signert samtykke. Kom i følge.',
      'På dagen for koloskopien, møt fastende, ta med legitimasjon og signerte samtykker, og kom i følge siden du ikke vil kunne kjøre. Ta også med tidligere medisinske rapporter og medisinlisten din. Omtrentlig varighet er tretti til seksti minutter, og total tid på klinikken er to til tre timer.',
      'Du har fullført all forberedelseinformasjon. Husk å følge den angitte dietten, ta Pleinvue som instruert, kom i følge inngrepsdagen og ta med de nødvendige dokumentene. Doktor Nardulli og teamet hans er til din tjeneste. Lykke til med koloskopien!',
    ],
  },
  nl: {
    langName: 'Nederlands', flag: '🇳🇱', dir: 'ltr',
    appTitle: 'Voorbereiding voor Coloscopie',
    appSubtitle: 'Stap-voor-stap gids',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Starten',
    nextBtn: 'Volgende',
    prevBtn: 'Vorige',
    audioBtn: 'Luisteren',
    audioStop: 'Stoppen',
    audioLoading: 'Laden...',
    stepOf: (c, t) => `Stap ${c} van ${t}`,
    screens: [
      { title: 'Vezelarme voeding', description: '3 dagen voor de coloscopie vezelarme voeding:\n• Witbrood, witte rijst, pasta\n• Vlees: kip, kalkoen, kalf, varken\n• Vis en zeevruchten\n• Eieren\n• Zuivelproducten\n• Sap zonder vruchtvlees\n• Water, kruidenthee, koffie, thee\n\n❌ Vermijden: groenten, fruit, peulvruchten, noten, volkoren', icon: '🥗', color: '#2db5a0' },
      { title: 'Algemene voorbereiding', description: 'Samenvatting van de volledige voorbereiding:\n\n📅 3 dagen voor: Vezelarme voeding\n📅 De dag ervoor: Alleen heldere vloeistoffen + Pleinvue®\n📅 Dag van coloscopie: Nuchter naar de kliniek\n\nVolg alle instructies strikt op.', icon: '📋', color: '#1a7a6e' },
      { title: 'Vezelarme voeding', description: 'In de 3 voorafgaande dagen, vermijd volledig:\n\n❌ Groenten en salades\n❌ Fruit (inclusief sap met vruchtvlees)\n❌ Peulvruchten (linzen, kikkererwten, bonen)\n❌ Noten\n❌ Volkorenbrood of granen\n❌ Zilvervliesrijst\n\n✅ Bij twijfel over een voedingsmiddel, vermijd het.', icon: '🥗', color: '#2db5a0' },
      { title: 'Heldere vloeistofdieet', description: 'De dag voor de coloscopie alleen heldere vloeistoffen:\n\n✅ Toegestaan:\n• Water\n• Kip- of groentesoep (zonder vaste delen)\n• Kruidenthee, thee of koffie (zonder melk)\n• Helder gelatine\n• Sap zonder vruchtvlees (niet rood/paars)\n\n❌ Verboden:\n• Melk en zuivelproducten\n• Alcohol\n• Rode of paarse vloeistoffen', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Uw voorbereiding', description: 'Pleinvue® is de voorgeschreven darmreinigingsoplossing.\n\n📦 Kit-inhoud:\n• 2 poederzakjes (dosissen A en B)\n\n🧪 Bereiding van elke dosis:\n1. Los 1 zakje op in 500 ml water\n2. Goed roeren tot volledig opgelost\n3. Drink 250 ml om de 15 minuten\n\n⚠️ Niet innemen op lege maag', icon: '💊', color: '#c9974a' },
      { title: '1e dosis Pleinvue®', description: '📅 Middag/avond voor de coloscopie:\n\n🕔 Tussen 17:00 en 20:00:\n1. Bereid de oplossing met het eerste zakje\n2. Drink 250 ml om de 15 minuten\n3. Drink daarna veel water\n\n💡 Tips:\n• Voeg citroensap toe voor betere smaak\n• Koud drinken voor gemakkelijkere inname\n• Blijf dicht bij het toilet\n• Laxerend effect na 30–60 minuten', icon: '🌅', color: '#e8a84a' },
      { title: 'Medicatie', description: '• Stop met Aspirine of andere bloedplaatjesremmers zoals Adiro®, Iscover®, Disgren®, Tiklid®, Plavix® tussen 3 en 8 dagen voor het onderzoek – raadpleeg uw arts bij twijfel.\n• Als u Sintrom® of een ander antistollingsmiddel (Xarelto®, Pradaxa®...) gebruikt, moet u uw arts raadplegen om te beoordelen of het moet worden gestopt of vervangen.\n• Bij hartaandoeningen: Breng uw elektrocardiogram, echocardiogram en de instructies van uw cardioloog mee. MELD HET ALS ANTIBIOTICAPROFYLAXE VEREIST IS.\n• Oraal ijzer, stop 7 dagen voor de coloscopie.\n• Het is NIET nodig om andere medicijnen te stoppen – neem tot 12 uur voor de test in.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2e dosis Pleinvue®', description: '📅 Ochtend van de coloscopie:\n\n🕔 Minstens 4 uur voor de procedure:\n1. Bereid de oplossing met het tweede zakje\n2. Drink 250 ml om de 15 minuten\n3. Stop met drinken minstens 2 uur voor de coloscopie\n\n⚠️ Zeer belangrijk:\n• Eet niets na de tweede dosis\n• Alleen water tot 2 uur voor de procedure\n• Kom nuchter en schoon aan', icon: '🌙', color: '#2d6fad' },
      { title: 'Belangrijk', description: '• Drink geen alcohol, melk of iets roods of paars (bijv. bessensap) of andere dranken die vruchtvlees bevatten.\n• Eet niet tijdens het innemen van Pleinvue® en tot na de klinische procedure.\n• U mag op de dag van de coloscopie niet autorijden of gevaarlijke machines bedienen.\n• BRENG DE ONDERTEKENDE TOESTEMMINGSFORMULIEREN VOOR COLOSCOPIE EN SEDATIE MEE.\n• Kom onder begeleiding naar het onderzoek met iemand die kan rijden of u kan helpen bij uw terugkeer naar huis.\n• Er is een mogelijkheid dat u bij therapeutische ingrepen, zoals het verwijderen van poliepen, uw afspraken de volgende dag moet annuleren.', icon: '⚠️', color: '#d97706' },
      { title: 'Dag van de coloscopie', description: '📋 Checklist voor de dag van de procedure:\n\n✅ Nuchter aanwezig zijn (niets eten/drinken 2 uur voor)\n✅ Legitimatiebewijs meenemen\n✅ Ondertekende toestemmingen meenemen\n✅ Kom met begeleiding (u kunt NIET rijden)\n✅ Breng eerdere medische rapporten mee\n✅ Breng lijst van huidige medicijnen mee\n✅ Comfortabele, losse kleding\n\n⏱️ Geschatte duur: 30–60 minuten\n🏥 Totale tijd in het centrum: 2–3 uur', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Uw arts is beschikbaar voor alle vragen.\n\nAls u vragen heeft over de voorbereiding:\n\n📞 Neem contact op met de kliniek voor de procedure\n\n✅ U heeft alle voorbereidingsinformatie voltooid.\n\nOnthoud:\n• Volg de aangegeven voeding\n• Neem Pleinvue® in zoals geïnstrueerd\n• Kom begeleid op de dag van de procedure\n• Breng de gevraagde documenten mee\n\nSucces met uw coloscopie!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Drie dagen voor uw coloscopie volgt u een vezelarme voeding. U mag wit brood, witte rijst, pasta, vlees zoals kip of rundvlees, vis, eieren en zuivelproducten eten. U moet groenten, fruit, peulvruchten, noten en volkoren producten volledig vermijden.',
      'Hier is de samenvatting van uw voorbereiding. Drie dagen voor: vezelarme voeding. De dag ervoor: alleen heldere vloeistoffen en Pleinvue. De dag van de coloscopie: nuchter naar het medisch centrum.',
      'Onthoud dat u in de drie dagen daarvoor groenten, salades, fruit, sap met vruchtvlees, peulvruchten, noten, volkorenbrood en granen volledig moet vermijden. Bij twijfel over een voedingsmiddel is het beter om het te vermijden.',
      'De dag voor de coloscopie mag u alleen heldere vloeistoffen: water, soep zonder vaste delen, kruidenthee, thee of koffie zonder melk, helder gelatine en sap zonder vruchtvlees dat niet rood of paars is. Melk, alcohol en rode of paarse vloeistoffen zijn verboden.',
      'Pleinvue is de voorgeschreven darmreinigingsoplossing. Het bevat twee zakjes. Om elke dosis te bereiden, lost u een zakje op in vijfhonderd milliliter water, roert u goed en drinkt u tweehonderd vijftig milliliter om de vijftien minuten. Neem Pleinvue niet in op lege maag.',
      'De middag of avond voor de coloscopie, tussen zeventien en twintig uur, bereid u de oplossing met het eerste zakje en drinkt u die langzaam op. U kunt citroensap toevoegen voor betere smaak. Drinkt u het koud. Het laxerend effect begint na dertig tot zestig minuten. Blijf dicht bij het toilet.',
      'Medicatie. U moet stoppen met Aspirine of andere bloedplaatjesremmers tussen drie en acht dagen voor het onderzoek. Raadpleeg uw arts bij twijfel. Als u antistollingsmiddelen gebruikt, raadpleeg uw arts. Bij hartaandoeningen, breng uw elektrocardiogram en de instructies van uw cardioloog mee.',
      'Op de ochtend van de coloscopie, minstens vier uur voor de procedure, bereid u de oplossing met het tweede zakje en drinkt die op. Stop met drinken minstens twee uur voor de procedure. Eet niets na de tweede dosis. Alleen water tot twee uur voor de procedure.',
      'Belangrijk. Drink geen alcohol, melk of iets roods of paars, zoals bessensap, of andere dranken die vruchtvlees bevatten. Eet niet tijdens het innemen van Pleinvue en tot na de procedure. U mag op de dag van de coloscopie niet autorijden. Vergeet niet de ondertekende toestemmingen mee te nemen. Kom met begeleiding.',
      'Op de dag van de coloscopie komt u nuchter aan, brengt uw legitimatiebewijs en de ondertekende toestemmingen mee, en komt u begeleid omdat u niet kunt rijden. Breng ook eerdere medische rapporten en uw medicatielijst mee. De geschatte duur is dertig tot zestig minuten, en de totale tijd in het centrum is twee tot drie uur.',
      'U heeft alle voorbereidingsinformatie voltooid. Onthoud de aangegeven voeding te volgen, Pleinvue in te nemen zoals geïnstrueerd, begeleid te komen op de dag van de procedure en de gevraagde documenten mee te brengen. Dokter Nardulli en zijn team staan tot uw beschikking. Succes met uw coloscopie!',
    ],
  },
  fi: {
    langName: 'Suomi', flag: '🇫🇮', dir: 'ltr',
    appTitle: 'Valmistautuminen Kolonoskopiaan',
    appSubtitle: 'Vaiheittainen opas',
    doctorLabel: 'Dr. Nardulli',
    startBtn: 'Aloita',
    nextBtn: 'Seuraava',
    prevBtn: 'Edellinen',
    audioBtn: 'Kuuntele',
    audioStop: 'Pysäytä',
    audioLoading: 'Ladataan...',
    stepOf: (c, t) => `Vaihe ${c} / ${t}`,
    screens: [
      { title: 'Vähäkuituinen ruokavalio', description: '3 päivää ennen kolonoskopiaa vähäkuituinen ruokavalio:\n• Vaalea leipä, valkoinen riisi, pasta\n• Liha: kana, kalkkuna, vasikka, sianliha\n• Kala ja äyriäiset\n• Munat\n• Maitotuotteet\n• Mehut ilman hedelmälihaa\n• Vesi, yrttiteet, kahvi, tee\n\n❌ Vältä: vihanneksia, hedelmiä, palkokasveja, pähkinöitä, täysjyvää', icon: '🥗', color: '#2db5a0' },
      { title: 'Yleinen valmistautuminen', description: 'Koko valmistautumisen yhteenveto:\n\n📅 3 päivää ennen: Vähäkuituinen ruokavalio\n📅 Edellisenä päivänä: Vain kirkkaat nesteet + Pleinvue®\n📅 Kolonoskopiapäivä: Paastoaminen, klinikolle\n\nNoudeta kaikkia ohjeita huolellisesti.', icon: '📋', color: '#1a7a6e' },
      { title: 'Vähäkuituinen ruokavalio', description: 'Edellisinä 3 päivänä vältä täysin:\n\n❌ Vihanneksia ja salaatteja\n❌ Hedelmiä (mukaan lukien mehut hedelmälihalla)\n❌ Palkokasveja (linssit, kikherneet, pavut)\n❌ Pähkinöitä\n❌ Täysjyväleipää tai -viljaa\n❌ Ruskeaa riisiä\n\n✅ Epävarmoissa tapauksissa, on parempi välttää.', icon: '🥗', color: '#2db5a0' },
      { title: 'Kirkkaiden nesteiden ruokavalio', description: 'Edellisenä päivänä vain kirkkaat nesteet:\n\n✅ Sallittu:\n• Vesi\n• Kana- tai kasvisliemi (ilman kiinteitä)\n• Yrttiteet, tee tai kahvi (ilman maitoa)\n• Kirkas hyytelö\n• Mehu ilman hedelmälihaa (ei punainen/violetti)\n\n❌ Kielletty:\n• Maito ja maitotuotteet\n• Alkoholi\n• Punaiset tai violetit nesteet', icon: '🥤', color: '#4db8a8' },
      { title: 'Pleinvue® — Valmistautumisesi', description: 'Pleinvue® on määrätty suolen puhdistusliuos.\n\n📦 Paketin sisältö:\n• 2 jauhepussia (annokset A ja B)\n\n🧪 Jokaisen annoksen valmistus:\n1. Liuota 1 pussi 500 ml:aan vettä\n2. Sekoita hyvin kunnes täysin liuennut\n3. Juo 250 ml 15 minuutin välein\n\n⚠️ Älä ota tyhjään mahaan', icon: '💊', color: '#c9974a' },
      { title: '1. annos Pleinvue®', description: '📅 Iltapäivä/ilta ennen kolonoskopiaa:\n\n🕔 Klo 17:00–20:00 välillä:\n1. Valmista liuos ensimmäisellä pussilla\n2. Juo 250 ml 15 minuutin välein\n3. Juo sen jälkeen runsaasti vettä\n\n💡 Vinkkejä:\n• Lisää sitruunamehua parantaaksesi makua\n• Juo kylmänä helpottaaksesi ottoa\n• Pysy lähellä kylpyhuonetta\n• Laksatiivinen vaikutus 30–60 minuutissa', icon: '🌅', color: '#e8a84a' },
      { title: 'Lääkitys', description: '• Keskeytä Aspiriinin tai muiden verihiutaleiden estäjien, kuten Adiro®, Iscover®, Disgren®, Tiklid®, Plavix®, käyttö 3–8 päivää ennen tutkimusta – kysy lääkäriltäsi, jos olet epävarma.\n• Jos käytät Sintrom®-valmistetta tai muuta antikoagulanttia (Xarelto®, Pradaxa®...), sinun on neuvoteltava lääkärisi kanssa sen keskeyttämisestä tai korvaamisesta.\n• Sydänsairauksissa: Ota mukaan sydänsähkökäyrä, sydämen ultraäänitutkimus ja kardiologin ohjeet. ILMOITA, JOS ANTIBIOOTTIPROFYLAKSIA VAADITAAN.\n• Suun kautta otettava rauta, keskeytä 7 päivää ennen kolonoskopiaa.\n• Muiden lääkkeiden keskeyttäminen EI ole tarpeen – ota jopa 12 tuntia ennen testiä.', icon: '⚕️', color: '#1a7a6e' },
      { title: '2. annos Pleinvue®', description: '📅 Kolonoskopiapäivän aamu:\n\n🕔 Vähintään 4 tuntia ennen toimenpidettä:\n1. Valmista liuos toisella pussilla\n2. Juo 250 ml 15 minuutin välein\n3. Lopeta juominen vähintään 2 tuntia ennen\n\n⚠️ Erittäin tärkeää:\n• Älä syö mitään toisen annoksen jälkeen\n• Vain vettä 2 tuntia ennen\n• Saavu puhtaana ja paastoamalla', icon: '🌙', color: '#2d6fad' },
      { title: 'Tärkeää', description: '• Älä juo alkoholia, maitoa tai mitään punaista tai violettia (esim. marjamehua) tai muita hedelmälihaa sisältäviä juomia.\n• Älä syö Pleinvue®-valmisteen ottamisen aikana ja ennen kuin kliinisen toimenpiteen jälkeen.\n• Et voi ajaa autoa kolonoskopiaklinikkapäivänä tai käyttää vaarallisia koneita.\n• TUO MUKANASI ALLEKIRJOITETUT SUOSTUMUKSET KOLONOSKOPIAAN JA RAUHOITUKSEEN.\n• Tule tutkimukseen saattajan kanssa, joka voi ajaa tai auttaa sinua kotimatkalla.\n• On mahdollista, että terapeuttisten toimenpiteiden, kuten polyyppien poiston, yhteydessä joudut perumaan seuraavan päivän menosi.', icon: '⚠️', color: '#d97706' },
      { title: 'Kolonoskopiapäivä', description: '📋 Tarkistuslista toimenpidepäivälle:\n\n✅ Saavu paastoamalla (ei ruokaa/juomaa 2h ennen)\n✅ Ota mukaan henkilöllisyystodistus\n✅ Ota mukaan allekirjoitetut suostumukset\n✅ Tule saattajan kanssa (ET VOI ajaa)\n✅ Ota mukaan aiemmat lääkärinlausunnot\n✅ Ota mukaan nykyisten lääkkeiden lista\n✅ Mukavat, löysät vaatteet\n\n⏱️ Arvioitu kesto: 30–60 minuuttia\n🏥 Kokonaisaika klinikalla: 2–3 tuntia', icon: '🏥', color: '#0d4f4a' },
      { title: 'Dr. Nardulli', description: '👨‍⚕️ Lääkärisi on käytettävissä kaikissa kysymyksissä.\n\nJos sinulla on kysyttävää valmistautumisesta:\n\n📞 Ota yhteyttä klinikkaan ennen toimenpidettä\n\n✅ Olet täyttänyt kaikki valmistautumistiedot.\n\nMuista:\n• Noudattaa ilmoitettua ruokavaliota\n• Ottaa Pleinvue® ohjeiden mukaan\n• Tulla saattajan kanssa toimenpidepäivänä\n• Ottaa mukaan vaaditut asiakirjat\n\nOnnea kolonoskopiaan!', icon: '👨‍⚕️', color: '#1a7a6e' },
    ],
    narrative: [
      'Kolme päivää ennen kolonoskopiaa noudata vähäkuituista ruokavaliota. Voit syödä vaaleaa leipää, valkoista riisiä, pastaa, lihaa kuten kanaa tai naudanlihaa, kalaa, munia ja maitotuotteita. Sinun on täysin vältettävä vihanneksia, hedelmiä, palkokasveja, pähkinöitä ja täysjyvätuotteita.',
      'Tässä on yhteenveto valmistautumisestasi. Kolme päivää ennen: vähäkuituinen ruokavalio. Edellisenä päivänä: vain kirkkaat nesteet ja Pleinvue. Kolonoskopiapäivänä: saavu paastoamalla lääketieteelliseen keskukseen.',
      'Muista, että edellisinä kolmena päivänä sinun on täysin vältettävä vihanneksia, salaatteja, hedelmiä, mehuja hedelmälihalla, palkokasveja, pähkinöitä, täysjyväleipää ja viljoja. Epävarmoissa tapauksissa on parempi välttää.',
      'Edellisenä päivänä voit ottaa vain kirkkaat nesteet: vettä, liemiä ilman kiinteitä, yrttiteetä, teetä tai kahvia ilman maitoa, kirkasta hyytelöä ja mehuja ilman hedelmälihaa, jotka eivät ole punaisia tai violetteja. Maito, alkoholi ja punaiset tai violetit nesteet ovat kiellettyjä.',
      'Pleinvue on määrätty suolen puhdistusliuos. Se sisältää kaksi pussia. Jokaisen annoksen valmistamiseksi liuota yksi pussi viiteensataan millilitraan vettä, sekoita hyvin ja juo kaksisataaviisikymmentä millilitraa viidentoista minuutin välein. Älä ota Pleinvueta tyhjään mahaan.',
      'Iltapäivänä tai illalla ennen kolonoskopiaa, kello seitsemäntoista ja kahdenkymmenen välillä, valmista liuos ensimmäisellä pussilla ja juo se hitaasti. Voit lisätä sitruunamehua maun parantamiseksi. Juo kylmänä. Laksatiivinen vaikutus alkaa kolmessakymmenessä tai kuudessakymmenessä minuutissa. Pysy lähellä kylpyhuonetta.',
      'Lääkitys. Sinun on keskeytettävä Aspiriinin tai muiden verihiutaleiden estäjien käyttö kolme tai kahdeksan päivää ennen tutkimusta. Kysy lääkäriltäsi, jos olet epävarma. Jos käytät antikoagulantteja, kysy lääkäriltä. Sydänsairauksissa ota mukaan sydänsähkökäyrä ja kardiologin ohjeet.',
      'Kolonoskopiapäivän aamuna, vähintään neljä tuntia ennen toimenpidettä, valmista liuos toisella pussilla ja juo se. Lopeta juominen vähintään kaksi tuntia ennen toimenpidettä. Älä syö mitään toisen annoksen jälkeen. Vain vettä kaksi tuntia ennen toimenpidettä.',
      'Tärkeää. Älä juo alkoholia, maitoa tai mitään punaista tai violettia, kuten marjamehua, tai muita hedelmälihaa sisältäviä juomia. Älä syö Pleinvueta ottaessasi ja ennen kuin toimenpide on päättynyt. Et voi ajaa autoa kolonoskopiapäivänä. Muista tuoda allekirjoitetut suostumukset. Tule saattajan kanssa.',
      'Kolonoskopiapäivänä saavu paastoamalla, ota mukaan henkilöllisyystodistus ja allekirjoitetut suostumukset ja tule saattajan kanssa, koska et voi ajaa autoa. Ota myös mukaan aiemmat lääkärinlausunnot ja lääkelistasi. Arvioitu kesto on kolmekymmentä tai kuusikymmentä minuuttia, ja kokonaisaika klinikalla on kaksi tai kolme tuntia.',
      'Olet täyttänyt kaikki valmistautumistiedot. Muista noudattaa ilmoitettua ruokavaliota, ottaa Pleinvue ohjeiden mukaan, tulla saattajan kanssa toimenpidepäivänä ja ottaa mukaan vaaditut asiakirjat. Tohtori Nardulli ja hänen tiiminsä ovat palveluksessasi. Onnea kolonoskopiaan!',
    ],
  },
};

// ─── Gemini TTS ───────────────────────────────────────────────────────────────
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

async function generateSpeech(text: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } },
      },
    },
  });
  const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioData) throw new Error('No audio data');
  return `data:audio/wav;base64,${audioData}`;
}

// ─── Components ───────────────────────────────────────────────────────────────

function ScreenIcon({ icon, color, size = 64 }: { icon: string; color: string; size?: number }) {
  return (
    <div
      className="rounded-2xl flex items-center justify-center flex-shrink-0"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${color}22 0%, ${color}44 100%)`,
        border: `2px solid ${color}33`,
        fontSize: size * 0.45,
      }}
    >
      {icon}
    </div>
  );
}

function AudioButton({
  narrative,
  t,
}: {
  narrative: string;
  t: Translation;
}) {
  const [state, setState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleToggle = useCallback(async () => {
    if (state === 'playing') {
      audioRef.current?.pause();
      setState('idle');
      return;
    }
    if (state === 'loading') return;

    setState('loading');
    try {
      const dataUrl = await generateSpeech(narrative);
      const audio = new Audio(dataUrl);
      audioRef.current = audio;
      audio.onended = () => setState('idle');
      audio.onerror = () => setState('idle');
      await audio.play();
      setState('playing');
    } catch {
      setState('idle');
    }
  }, [state, narrative]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, [narrative]);

  const label = state === 'loading' ? t.audioLoading : state === 'playing' ? t.audioStop : t.audioBtn;
  const icon = state === 'loading' ? '⏳' : state === 'playing' ? '⏹' : '🔊';

  return (
    <button
      onClick={handleToggle}
      disabled={state === 'loading'}
      className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 relative"
      style={{
        background: state === 'playing'
          ? 'linear-gradient(135deg, #d97706, #f59e0b)'
          : 'linear-gradient(135deg, #1a7a6e, #2db5a0)',
        color: 'white',
        opacity: state === 'loading' ? 0.7 : 1,
        boxShadow: state === 'playing' ? '0 4px 16px rgba(217,119,6,0.35)' : '0 4px 16px rgba(26,122,110,0.35)',
      }}
    >
      <span className={state === 'loading' ? 'animate-spin inline-block' : ''}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function DescriptionText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" />;
        const isBullet = line.startsWith('•') || line.startsWith('❌') || line.startsWith('✅') || line.startsWith('📅') || line.startsWith('🕔') || line.startsWith('💡') || line.startsWith('📦') || line.startsWith('🧪') || line.startsWith('⚠️') || line.startsWith('📞') || line.startsWith('📋') || line.startsWith('⏱️') || line.startsWith('🏥') || line.startsWith('👨‍⚕️');
        return (
          <p
            key={i}
            className="text-sm leading-relaxed"
            style={{
              paddingLeft: isBullet ? '0' : '0',
              color: line.startsWith('❌') ? '#dc2626' : line.startsWith('✅') ? '#16a34a' : line.startsWith('⚠️') ? '#d97706' : '#374151',
              fontWeight: (line.startsWith('📅') || line === line.toUpperCase() && line.length > 5) ? '600' : '400',
            }}
          >
            {line}
          </p>
        );
      })}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState<Language>('es');
  const [step, setStep] = useState<'lang' | 'welcome' | 'guide'>('lang');
  const [currentScreen, setCurrentScreen] = useState(0);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');
  const [animKey, setAnimKey] = useState(0);

  const t = TRANSLATIONS[lang];
  const totalScreens = t.screens.length;
  const screen = t.screens[currentScreen];

  const goNext = () => {
    if (currentScreen < totalScreens - 1) {
      setSlideDirection('right');
      setAnimKey(k => k + 1);
      setCurrentScreen(s => s + 1);
    }
  };

  const goPrev = () => {
    if (currentScreen > 0) {
      setSlideDirection('left');
      setAnimKey(k => k + 1);
      setCurrentScreen(s => s - 1);
    }
  };

  const changeLang = (newLang: Language) => {
    setLang(newLang);
    setShowLangMenu(false);
    setCurrentScreen(0);
    setStep('welcome');
  };

  const isRTL = LANGUAGES[lang].dir === 'rtl';

  // ── Language Selection Screen ──
  if (step === 'lang') {
    return (
      <div
        className="min-h-dvh flex flex-col items-center justify-center p-6"
        style={{
          background: 'linear-gradient(160deg, #0d4f4a 0%, #1a7a6e 40%, #2db5a0 100%)',
        }}
      >
        <div className="animate-fade-slide-up w-full max-w-md">
          <div className="text-center mb-10">
            <div className="text-6xl mb-4">🏥</div>
            <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Lora, serif' }}>
              Colonoscopy Prep
            </h1>
            <p className="text-teal-100 text-sm opacity-80">Dr. Nardulli · Select your language</p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="grid grid-cols-2 gap-2">
              {(Object.entries(LANGUAGES) as [Language, typeof LANGUAGES[Language]][]).map(([code, meta]) => (
                <button
                  key={code}
                  onClick={() => changeLang(code)}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all duration-150 hover:scale-102 active:scale-98"
                  style={{
                    background: lang === code ? 'linear-gradient(135deg, #1a7a6e, #2db5a0)' : 'rgba(13,79,74,0.07)',
                    border: `1px solid ${lang === code ? '#2db5a0' : 'rgba(13,79,74,0.1)'}`,
                    color: lang === code ? 'white' : '#1a1f2e',
                  }}
                >
                  <span className="text-2xl">{meta.flag}</span>
                  <span className="text-sm font-medium">{meta.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center mt-6 text-teal-100 text-xs opacity-60">
            Asistente de Preparación · Powered by Gemini AI
          </div>
        </div>
      </div>
    );
  }

  // ── Welcome Screen ──
  if (step === 'welcome') {
    return (
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="min-h-dvh flex flex-col items-center justify-center p-6"
        style={{
          background: 'linear-gradient(160deg, #0d4f4a 0%, #1a7a6e 50%, #2db5a0 100%)',
        }}
      >
        <div className="w-full max-w-md animate-fade-slide-up">
          {/* Lang switcher */}
          <div className="flex justify-end mb-6">
            <button
              onClick={() => setStep('lang')}
              className="flex items-center gap-2 px-3 py-2 rounded-full text-sm text-white/80 hover:text-white transition-colors"
              style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <span>{LANGUAGES[lang].flag}</span>
              <span>{LANGUAGES[lang].name}</span>
              <span className="text-xs">▾</span>
            </button>
          </div>

          {/* Hero card */}
          <div className="glass-card rounded-3xl p-8 text-center mb-6">
            <div className="text-7xl mb-4">🔬</div>
            <h1
              className="text-3xl font-bold mb-2"
              style={{ fontFamily: 'Lora, serif', color: 'var(--teal-deep)' }}
            >
              {t.appTitle}
            </h1>
            <p className="text-sm mb-1" style={{ color: 'var(--warm-gray)' }}>
              {t.appSubtitle}
            </p>
            <p className="text-xs font-medium mt-2" style={{ color: 'var(--teal-mid)' }}>
              {t.doctorLabel}
            </p>

            <div
              className="mt-6 pt-6 grid grid-cols-3 gap-4 text-center"
              style={{ borderTop: '1px solid rgba(13,79,74,0.1)' }}
            >
              {[
                { icon: '📅', label: '3 días previos', sub: 'Dieta' },
                { icon: '💊', label: 'Pleinvue®', sub: '2 dosis' },
                { icon: '🏥', label: 'Día prueba', sub: 'Checklist' },
              ].map((item, i) => (
                <div key={i}>
                  <div className="text-2xl mb-1">{item.icon}</div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--teal-deep)' }}>{item.label}</div>
                  <div className="text-xs" style={{ color: 'var(--warm-gray)' }}>{item.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => { setCurrentScreen(0); setStep('guide'); }}
            className="w-full py-4 rounded-2xl text-white text-lg font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(135deg, #1a7a6e, #2db5a0)',
              boxShadow: '0 8px 24px rgba(45,181,160,0.4)',
            }}
          >
            {t.startBtn} →
          </button>
        </div>
      </div>
    );
  }

  // ── Guide Screen ──
  const progressPct = ((currentScreen + 1) / totalScreens) * 100;

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="min-h-dvh flex flex-col"
      style={{ background: 'var(--cream)' }}
    >
      {/* Header */}
      <header
        className="px-4 py-3 flex items-center justify-between sticky top-0 z-20"
        style={{
          background: 'rgba(250,248,244,0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(13,79,74,0.08)',
        }}
      >
        <button
          onClick={() => setStep('welcome')}
          className="text-sm font-medium flex items-center gap-1 transition-colors"
          style={{ color: 'var(--teal-mid)' }}
        >
          ← {t.doctorLabel}
        </button>

        <div className="text-xs font-medium" style={{ color: 'var(--warm-gray)' }}>
          {t.stepOf(currentScreen + 1, totalScreens)}
        </div>

        <button
          onClick={() => setStep('lang')}
          className="text-lg"
          title="Change language"
        >
          {LANGUAGES[lang].flag}
        </button>
      </header>

      {/* Progress bar */}
      <div className="h-1 w-full" style={{ background: 'rgba(13,79,74,0.08)' }}>
        <div
          className="h-full progress-bar-inner"
          style={{
            width: `${progressPct}%`,
            background: 'linear-gradient(90deg, #1a7a6e, #2db5a0)',
            borderRadius: '0 2px 2px 0',
          }}
        />
      </div>

      {/* Step dots */}
      <div className="flex justify-center gap-1.5 py-3 px-4 overflow-x-auto">
        {t.screens.map((_, i) => (
          <button
            key={i}
            onClick={() => { setAnimKey(k => k + 1); setCurrentScreen(i); }}
            className="flex-shrink-0 rounded-full transition-all duration-300"
            style={{
              width: i === currentScreen ? 20 : 6,
              height: 6,
              background: i === currentScreen
                ? 'linear-gradient(90deg, #1a7a6e, #2db5a0)'
                : i < currentScreen
                  ? '#2db5a044'
                  : 'rgba(13,79,74,0.12)',
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-4 pb-4">
        <div
          key={animKey}
          className="animate-fade-slide-up max-w-lg mx-auto"
        >
          {/* Screen card */}
          <div
            className="glass-card rounded-3xl p-6 mb-4"
            style={{ minHeight: '60vh' }}
          >
            {/* Icon + title */}
            <div className="flex items-start gap-4 mb-5">
              <ScreenIcon
                icon={screen.icon}
                color={screen.color}
                size={64}
              />
              <div className="flex-1 min-w-0">
                <h2
                  className="text-xl font-bold leading-tight mb-1"
                  style={{ fontFamily: 'Lora, serif', color: 'var(--teal-deep)' }}
                >
                  {screen.title}
                </h2>
                <div
                  className="h-0.5 rounded-full"
                  style={{ width: 40, background: screen.color }}
                />
              </div>
            </div>

            {/* Description */}
            <div
              className="rounded-2xl p-4 mb-4"
              style={{ background: `${screen.color}08`, border: `1px solid ${screen.color}22` }}
            >
              <DescriptionText text={screen.description} />
            </div>

            {/* Audio button */}
            <div className="flex justify-center">
              <AudioButton narrative={t.narrative[currentScreen]} t={t} />
            </div>
          </div>
        </div>
      </main>

      {/* Navigation */}
      <nav
        className="px-4 py-4 flex items-center justify-between gap-3 sticky bottom-0"
        style={{
          background: 'rgba(250,248,244,0.95)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(13,79,74,0.08)',
        }}
      >
        <button
          onClick={goPrev}
          disabled={currentScreen === 0}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl font-medium text-sm transition-all duration-200"
          style={{
            background: currentScreen === 0 ? 'rgba(13,79,74,0.05)' : 'rgba(13,79,74,0.08)',
            color: currentScreen === 0 ? 'rgba(13,79,74,0.3)' : 'var(--teal-deep)',
            border: `1px solid ${currentScreen === 0 ? 'transparent' : 'rgba(13,79,74,0.15)'}`,
            cursor: currentScreen === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          ← {t.prevBtn}
        </button>

        {/* Screen number display */}
        <div className="text-center flex-1">
          <div
            className="text-2xl font-bold"
            style={{ fontFamily: 'Lora, serif', color: 'var(--teal-mid)' }}
          >
            {currentScreen + 1}
            <span className="text-sm font-normal" style={{ color: 'var(--warm-gray)' }}>
              /{totalScreens}
            </span>
          </div>
        </div>

        {currentScreen < totalScreens - 1 ? (
          <button
            onClick={goNext}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl font-medium text-sm text-white transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
            style={{
              background: 'linear-gradient(135deg, #1a7a6e, #2db5a0)',
              boxShadow: '0 4px 16px rgba(45,181,160,0.35)',
            }}
          >
            {t.nextBtn} →
          </button>
        ) : (
          <button
            onClick={() => setStep('welcome')}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl font-medium text-sm text-white transition-all duration-200 hover:scale-[1.03]"
            style={{
              background: 'linear-gradient(135deg, #c9974a, #f0c070)',
              boxShadow: '0 4px 16px rgba(201,151,74,0.35)',
            }}
          >
            ✓ Fin
          </button>
        )}
      </nav>
    </div>
  );
}
