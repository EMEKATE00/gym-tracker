import type { Macros, Meal } from '../db/types';
import { findBaseFood } from './foods';
import { PRICE_PER_KG } from './prices';
import { macrosFor, sumMacros } from '../lib/nutrition';

/** Ingredient: [base food name, grams for the whole recipe]. */
export type Ingredient = [name: string, grams: number];

export interface Recipe {
  key: string;
  name: string;
  meals: Meal[];
  servings: number;
  minutes: number;
  tags: string[];
  ingredients: Ingredient[];
  steps: string[];
}

export const RECIPES: Recipe[] = [
  {
    key: 'porridge-proteico',
    name: 'Porridge proteico de avena y plátano',
    meals: ['desayuno'],
    servings: 1,
    minutes: 7,
    tags: ['Alto en proteína', 'Rápido'],
    ingredients: [
      ['Copos de avena', 50],
      ['Leche semidesnatada', 200],
      ['Proteína whey en polvo', 25],
      ['Plátano', 100],
      ['Crema de cacahuete', 10],
    ],
    steps: [
      'Calienta la leche con la avena a fuego medio 4–5 minutos, removiendo, hasta que espese.',
      'Fuera del fuego, añade la proteína y remueve bien para que no queden grumos.',
      'Sirve con el plátano en rodajas y la crema de cacahuete por encima.',
    ],
  },
  {
    key: 'tortitas-avena-claras',
    name: 'Tortitas de avena y claras con arándanos',
    meals: ['desayuno', 'merienda'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Copos de avena', 60],
      ['Clara de huevo', 132],
      ['Plátano', 60],
      ['Arándanos', 60],
      ['Miel', 10],
    ],
    steps: [
      'Tritura la avena, las claras y el plátano hasta tener una masa lisa.',
      'Haz las tortitas en una sartén antiadherente a fuego medio, 2 minutos por cada lado.',
      'Sirve con los arándanos y un hilo de miel.',
    ],
  },
  {
    key: 'bol-skyr-frutos-rojos',
    name: 'Bol de skyr con frutos rojos y muesli',
    meals: ['desayuno', 'merienda'],
    servings: 1,
    minutes: 3,
    tags: ['Alto en proteína', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Yogur proteico o skyr natural', 250],
      ['Fresas', 100],
      ['Arándanos', 50],
      ['Muesli', 30],
      ['Semillas de chía', 10],
    ],
    steps: ['Pon el skyr en un bol y añade la fruta troceada, el muesli y la chía por encima.'],
  },
  {
    key: 'tostada-aguacate-huevo',
    name: 'Tostadas de aguacate y huevo',
    meals: ['desayuno', 'cena'],
    servings: 1,
    minutes: 10,
    tags: ['Grasas saludables'],
    ingredients: [
      ['Pan integral', 60],
      ['Aguacate', 50],
      ['Huevo', 110],
      ['Tomate', 60],
      ['Aceite de oliva', 3],
    ],
    steps: [
      'Tuesta el pan y unta el aguacate machacado con sal y pimienta.',
      'Haz los huevos a la plancha con unas gotas de aceite, o escalfados.',
      'Monta las tostadas con el tomate en rodajas y los huevos encima.',
    ],
  },
  {
    key: 'bol-pollo-arroz-brocoli',
    name: 'Bol de pollo, arroz y brócoli',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 25,
    tags: ['Alto en proteína', 'Para llevar'],
    ingredients: [
      ['Pechuga de pollo (cruda)', 150],
      ['Arroz blanco (crudo)', 70],
      ['Brócoli', 150],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece el arroz y el brócoli (este, 5 minutos al vapor o hervido).',
      'Corta el pollo en tiras y saltéalo con el aceite, sal, ajo en polvo y pimentón.',
      'Monta el bol con el arroz, el brócoli y el pollo. Aguanta bien en táper 3 días.',
    ],
  },
  {
    key: 'pasta-atun-tomate',
    name: 'Pasta integral con atún y tomate',
    meals: ['comida'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Pasta integral (cruda)', 80],
      ['Atún al natural en lata (escurrido)', 112],
      ['Tomate triturado', 150],
      ['Cebolla', 50],
      ['Aceite de oliva', 8],
      ['Queso parmesano', 10],
    ],
    steps: [
      'Cuece la pasta según el paquete.',
      'Pocha la cebolla picada en el aceite, añade el tomate y deja reducir 8 minutos con orégano.',
      'Incorpora el atún, mezcla con la pasta y termina con el parmesano.',
    ],
  },
  {
    key: 'salmon-boniato-esparragos',
    name: 'Salmón al horno con boniato y espárragos',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 30,
    tags: ['Omega 3'],
    ingredients: [
      ['Salmón (crudo)', 150],
      ['Boniato (crudo)', 200],
      ['Espárragos verdes', 100],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Hornea el boniato en dados a 200 °C durante 15 minutos.',
      'Añade el salmón y los espárragos a la bandeja con el aceite, sal y limón.',
      'Hornea 12 minutos más.',
    ],
  },
  {
    key: 'ensalada-garbanzos-atun',
    name: 'Ensalada de garbanzos, atún y huevo',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 10,
    tags: ['Sin cocinar', 'Para llevar'],
    ingredients: [
      ['Garbanzos cocidos (bote, escurridos)', 150],
      ['Atún al natural en lata (escurrido)', 56],
      ['Huevo', 55],
      ['Tomate', 100],
      ['Pepino', 80],
      ['Cebolla', 30],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Enjuaga los garbanzos y cuece el huevo 10 minutos.',
      'Trocea las verduras y mezcla todo con el aceite, vinagre y sal.',
    ],
  },
  {
    key: 'lentejas-verduras',
    name: 'Lentejas con verduras',
    meals: ['comida'],
    servings: 2,
    minutes: 25,
    tags: ['Vegetariana', 'Alta en fibra'],
    ingredients: [
      ['Lentejas cocidas (bote, escurridas)', 400],
      ['Zanahoria', 80],
      ['Pimiento rojo', 100],
      ['Cebolla', 100],
      ['Tomate triturado', 100],
      ['Aceite de oliva', 15],
    ],
    steps: [
      'Sofríe la cebolla, el pimiento y la zanahoria picados en el aceite durante 8 minutos.',
      'Añade el tomate, pimentón y comino, y cocina 3 minutos.',
      'Incorpora las lentejas enjuagadas con un vaso de agua y cuece 10 minutos.',
    ],
  },
  {
    key: 'wrap-pavo',
    name: 'Wrap de pavo y queso fresco',
    meals: ['comida', 'cena', 'merienda'],
    servings: 1,
    minutes: 5,
    tags: ['Rápido', 'Para llevar'],
    ingredients: [
      ['Tortilla de trigo (wrap)', 60],
      ['Fiambre de pechuga de pavo', 75],
      ['Queso fresco batido 0%', 50],
      ['Lechuga', 30],
      ['Tomate', 60],
    ],
    steps: ['Unta la tortilla con el queso batido, añade el pavo y la verdura, y enróllala.'],
  },
  {
    key: 'tortilla-claras-espinacas',
    name: 'Tortilla de claras con espinacas y champiñones',
    meals: ['cena', 'desayuno'],
    servings: 1,
    minutes: 12,
    tags: ['Alto en proteína', 'Bajo en calorías'],
    ingredients: [
      ['Clara de huevo', 200],
      ['Huevo', 55],
      ['Espinacas', 80],
      ['Champiñones', 100],
      ['Aceite de oliva', 5],
      ['Pan integral', 40],
    ],
    steps: [
      'Saltea los champiñones laminados y las espinacas con el aceite.',
      'Bate el huevo con las claras, viértelo encima y cuaja a fuego bajo con tapa.',
      'Acompaña con el pan.',
    ],
  },
  {
    key: 'merluza-papillote',
    name: 'Merluza en papillote con verduras y patata',
    meals: ['cena', 'comida'],
    servings: 1,
    minutes: 25,
    tags: ['Bajo en grasa'],
    ingredients: [
      ['Merluza (cruda)', 200],
      ['Patata (cruda)', 150],
      ['Calabacín', 150],
      ['Zanahoria', 60],
      ['Cebolla', 50],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Corta la patata en rodajas finas y hazla 4 minutos en el microondas.',
      'Pon en papel de horno la patata, las verduras en juliana y la merluza con el aceite, sal y limón.',
      'Cierra el paquete y hornea 15 minutos a 200 °C.',
    ],
  },
  {
    key: 'hamburguesa-fit',
    name: 'Hamburguesa casera fit',
    meals: ['cena', 'comida'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Carne picada de ternera 5% grasa (cruda)', 150],
      ['Pan integral', 70],
      ['Queso en lonchas tipo gouda', 20],
      ['Lechuga', 20],
      ['Tomate', 50],
      ['Cebolla', 30],
    ],
    steps: [
      'Forma la hamburguesa con la carne salpimentada y hazla a la plancha 3–4 minutos por lado.',
      'Pon el queso encima el último minuto para que se funda.',
      'Monta en el pan con la lechuga, el tomate y la cebolla.',
    ],
  },
  {
    key: 'batido-post-entreno',
    name: 'Batido post-entreno de plátano y avena',
    meals: ['merienda', 'desayuno', 'snacks'],
    servings: 1,
    minutes: 3,
    tags: ['Alto en proteína', 'Rápido', 'Post-entreno'],
    ingredients: [
      ['Leche desnatada', 300],
      ['Proteína whey en polvo', 30],
      ['Plátano', 120],
      ['Copos de avena', 30],
      ['Crema de cacahuete', 10],
    ],
    steps: ['Bate todo junto con un par de cubitos de hielo.'],
  },
  {
    key: 'pollo-curry-arroz',
    name: 'Pollo al curry ligero con arroz',
    meals: ['comida', 'cena'],
    servings: 2,
    minutes: 30,
    tags: ['Alto en proteína', 'Para llevar'],
    ingredients: [
      ['Pechuga de pollo (cruda)', 300],
      ['Arroz blanco (crudo)', 140],
      ['Cebolla', 100],
      ['Pimiento rojo', 100],
      ['Yogur natural', 125],
      ['Tomate triturado', 100],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece el arroz.',
      'Dora el pollo en dados con el aceite y resérvalo. Pocha la cebolla y el pimiento.',
      'Añade 2 cucharaditas de curry, el tomate y el pollo; cocina 8 minutos.',
      'Fuera del fuego, mezcla el yogur. Sirve con el arroz.',
    ],
  },
  {
    key: 'queso-batido-nueces',
    name: 'Queso batido con fresas, nueces y miel',
    meals: ['merienda', 'snacks', 'desayuno'],
    servings: 1,
    minutes: 3,
    tags: ['Alto en proteína', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Queso fresco batido 0%', 250],
      ['Fresas', 100],
      ['Nueces', 15],
      ['Miel', 10],
    ],
    steps: ['Pon el queso batido en un bol con las fresas, las nueces troceadas y la miel.'],
  },

  // ---- Desayunos ----
  {
    key: 'tostadas-tomate-pavo',
    name: 'Tostadas con tomate, aceite y pavo',
    meals: ['desayuno', 'merienda'],
    servings: 1,
    minutes: 5,
    tags: ['Rápido'],
    ingredients: [
      ['Pan integral', 80],
      ['Tomate', 100],
      ['Aceite de oliva', 5],
      ['Fiambre de pechuga de pavo', 60],
    ],
    steps: [
      'Tuesta el pan y frótalo con el tomate rallado.',
      'Añade un chorrito de aceite, una pizca de sal y el pavo por encima.',
    ],
  },
  {
    key: 'revuelto-espinacas',
    name: 'Huevos revueltos con espinacas y tostada',
    meals: ['desayuno', 'cena'],
    servings: 1,
    minutes: 8,
    tags: ['Alto en proteína', 'Rápido'],
    ingredients: [
      ['Huevo', 165],
      ['Espinacas', 60],
      ['Pan integral', 60],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Saltea las espinacas con el aceite 1 minuto.',
      'Añade los huevos batidos y remueve a fuego bajo hasta que cuajen pero sigan jugosos.',
      'Sirve con el pan tostado.',
    ],
  },
  {
    key: 'overnight-oats-manzana',
    name: 'Avena de la noche con manzana y chía',
    meals: ['desayuno'],
    servings: 1,
    minutes: 5,
    tags: ['Sin cocinar', 'Para llevar'],
    ingredients: [
      ['Copos de avena', 50],
      ['Yogur natural desnatado', 125],
      ['Leche desnatada', 100],
      ['Semillas de chía', 10],
      ['Manzana', 100],
    ],
    steps: [
      'Mezcla en un tarro la avena, el yogur, la leche, la chía y canela.',
      'Déjalo en la nevera toda la noche.',
      'Por la mañana añade la manzana troceada.',
    ],
  },
  {
    key: 'porridge-manzana-canela',
    name: 'Porridge de manzana, canela y nueces',
    meals: ['desayuno'],
    servings: 1,
    minutes: 8,
    tags: ['Vegetariana'],
    ingredients: [
      ['Copos de avena', 50],
      ['Leche semidesnatada', 250],
      ['Manzana', 120],
      ['Nueces', 10],
    ],
    steps: [
      'Cuece la avena con la leche y la manzana en dados 5 minutos, removiendo.',
      'Termina con canela y las nueces troceadas.',
    ],
  },
  {
    key: 'requeson-pina-almendras',
    name: 'Requesón con piña y almendras',
    meals: ['desayuno', 'merienda', 'snacks'],
    servings: 1,
    minutes: 3,
    tags: ['Alto en proteína', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Requesón', 150],
      ['Piña', 150],
      ['Almendras', 15],
    ],
    steps: ['Sirve el requesón con la piña troceada y las almendras por encima.'],
  },
  {
    key: 'tostada-burgos-mermelada',
    name: 'Tostadas de queso fresco y mermelada',
    meals: ['desayuno', 'merienda'],
    servings: 1,
    minutes: 4,
    tags: ['Rápido', 'Vegetariana'],
    ingredients: [
      ['Pan integral', 70],
      ['Queso fresco tipo Burgos 0%', 100],
      ['Mermelada', 15],
    ],
    steps: ['Tuesta el pan, pon el queso fresco en lonchas y un poco de mermelada encima.'],
  },
  {
    key: 'batido-verde',
    name: 'Batido verde de plátano y crema de cacahuete',
    meals: ['desayuno', 'merienda'],
    servings: 1,
    minutes: 3,
    tags: ['Vegetariana', 'Rápido'],
    ingredients: [
      ['Bebida de soja sin azúcar', 250],
      ['Plátano', 100],
      ['Espinacas', 30],
      ['Copos de avena', 30],
      ['Crema de cacahuete', 10],
    ],
    steps: ['Bate todo con hielo hasta que quede fino. No sabe a espinacas, de verdad.'],
  },

  // ---- Comidas ----
  {
    key: 'lentejas-guisadas',
    name: 'Lentejas guisadas de siempre',
    meals: ['comida'],
    servings: 4,
    minutes: 50,
    tags: ['Vegetariana', 'Alta en fibra', 'Para varios días'],
    ingredients: [
      ['Lentejas (secas)', 300],
      ['Patata (cruda)', 300],
      ['Zanahoria', 150],
      ['Cebolla', 120],
      ['Pimiento verde', 100],
      ['Tomate triturado', 150],
      ['Aceite de oliva', 20],
    ],
    steps: [
      'Sofríe la cebolla y el pimiento picados en el aceite 8 minutos.',
      'Añade el tomate, una cucharadita de pimentón y una hoja de laurel.',
      'Incorpora las lentejas lavadas, la zanahoria y la patata en trozos. Cubre con agua.',
      'Cuece a fuego suave 35–40 minutos, hasta que estén tiernas. Se congelan muy bien.',
    ],
  },
  {
    key: 'garbanzos-espinacas',
    name: 'Garbanzos con espinacas y huevo',
    meals: ['comida', 'cena'],
    servings: 2,
    minutes: 20,
    tags: ['Vegetariana', 'Alta en fibra'],
    ingredients: [
      ['Garbanzos cocidos (bote, escurridos)', 400],
      ['Espinacas', 200],
      ['Huevo', 110],
      ['Cebolla', 80],
      ['Tomate triturado', 100],
      ['Aceite de oliva', 15],
    ],
    steps: [
      'Cuece los huevos 10 minutos.',
      'Pocha la cebolla en el aceite, añade comino, pimentón y el tomate.',
      'Incorpora las espinacas y los garbanzos enjuagados con un poco de agua. Cocina 8 minutos.',
      'Sirve con el huevo duro troceado.',
    ],
  },
  {
    key: 'arroz-pollo-verduras',
    name: 'Arroz con pollo y verduras',
    meals: ['comida'],
    servings: 2,
    minutes: 40,
    tags: ['Alto en proteína', 'Para llevar'],
    ingredients: [
      ['Arroz blanco (crudo)', 160],
      ['Contramuslo de pollo sin piel (crudo)', 300],
      ['Pimiento rojo', 100],
      ['Judías verdes', 150],
      ['Tomate triturado', 100],
      ['Aceite de oliva', 20],
    ],
    steps: [
      'Dora el pollo troceado en el aceite y sácalo.',
      'Sofríe el pimiento y las judías, añade el tomate y pimentón.',
      'Vuelve a poner el pollo, el arroz y el doble de agua que de arroz. Cuece 18 minutos.',
      'Deja reposar 5 minutos tapado.',
    ],
  },
  {
    key: 'macarrones-bolonesa',
    name: 'Macarrones integrales a la boloñesa ligera',
    meals: ['comida'],
    servings: 2,
    minutes: 30,
    tags: ['Alto en proteína', 'Para llevar'],
    ingredients: [
      ['Pasta integral (cruda)', 160],
      ['Carne picada de ternera 5% grasa (cruda)', 250],
      ['Tomate triturado', 300],
      ['Cebolla', 100],
      ['Zanahoria', 80],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Pocha la cebolla y la zanahoria picadas en el aceite.',
      'Añade la carne y dórala. Incorpora el tomate y orégano y cocina 15 minutos.',
      'Mezcla con la pasta cocida.',
    ],
  },
  {
    key: 'alubias-verduras',
    name: 'Alubias estofadas con verduras',
    meals: ['comida'],
    servings: 2,
    minutes: 25,
    tags: ['Vegetariana', 'Alta en fibra'],
    ingredients: [
      ['Alubias cocidas (bote, escurridas)', 400],
      ['Calabacín', 200],
      ['Pimiento rojo', 100],
      ['Cebolla', 100],
      ['Tomate triturado', 150],
      ['Aceite de oliva', 15],
    ],
    steps: [
      'Sofríe la cebolla, el pimiento y el calabacín en dados 10 minutos.',
      'Añade el tomate y pimentón, y después las alubias enjuagadas con un vaso de agua.',
      'Cocina 10 minutos a fuego suave.',
    ],
  },
  {
    key: 'cuscus-pollo-verduras',
    name: 'Cuscús con pollo y verduras',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína', 'Rápido', 'Para llevar'],
    ingredients: [
      ['Cuscús (crudo)', 70],
      ['Pechuga de pollo (cruda)', 150],
      ['Calabacín', 100],
      ['Pimiento rojo', 80],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Hidrata el cuscús con el mismo volumen de agua hirviendo, tapado, 5 minutos.',
      'Saltea el pollo y las verduras en dados con el aceite, comino y sal.',
      'Mezcla todo y suelta el cuscús con un tenedor.',
    ],
  },
  {
    key: 'quinoa-garbanzos-burgos',
    name: 'Ensalada de quinoa, garbanzos y queso fresco',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 15,
    tags: ['Vegetariana', 'Para llevar'],
    ingredients: [
      ['Quinoa (cruda)', 60],
      ['Garbanzos cocidos (bote, escurridos)', 120],
      ['Pepino', 80],
      ['Tomate', 100],
      ['Queso fresco tipo Burgos', 60],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Lava la quinoa y cuécela 12 minutos. Enfría.',
      'Mezcla con los garbanzos, las verduras en dados y el queso. Aliña con aceite y limón.',
    ],
  },
  {
    key: 'pasta-pollo-espinacas',
    name: 'Pasta cremosa con pollo y espinacas',
    meals: ['comida'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Pasta (cruda)', 80],
      ['Pechuga de pollo (cruda)', 130],
      ['Espinacas', 60],
      ['Queso fresco batido 0%', 80],
      ['Queso parmesano', 10],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Cuece la pasta.',
      'Saltea el pollo en dados con el aceite y ajo; añade las espinacas hasta que se ablanden.',
      'Fuera del fuego, mezcla la pasta con el queso batido y un poco del agua de cocción para que quede cremoso. Termina con el parmesano.',
    ],
  },
  {
    key: 'arroz-tres-delicias',
    name: 'Arroz tres delicias casero',
    meals: ['comida', 'cena'],
    servings: 2,
    minutes: 25,
    tags: ['Para llevar'],
    ingredients: [
      ['Arroz blanco (crudo)', 140],
      ['Huevo', 110],
      ['Jamón cocido', 100],
      ['Guisantes', 100],
      ['Zanahoria', 80],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece el arroz (mejor si es del día anterior) y los guisantes con la zanahoria en dados.',
      'Haz una tortilla fina con los huevos y córtala en tiras.',
      'Saltea todo junto con el jamón en dados y un chorrito de salsa de soja.',
    ],
  },
  {
    key: 'ensalada-campera',
    name: 'Ensalada campera con atún',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 25,
    tags: ['Para llevar'],
    ingredients: [
      ['Patata (cruda)', 200],
      ['Atún al natural en lata (escurrido)', 56],
      ['Huevo', 55],
      ['Tomate', 100],
      ['Pimiento verde', 40],
      ['Aceite de oliva', 8],
    ],
    steps: [
      'Cuece la patata en dados 15 minutos y el huevo 10.',
      'Mezcla con el tomate, el pimiento picado y el atún. Aliña con aceite, vinagre y sal.',
    ],
  },
  {
    key: 'lomo-patatas-horno',
    name: 'Lomo con patatas y pimientos al horno',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 35,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Lomo de cerdo (crudo)', 150],
      ['Patata (cruda)', 200],
      ['Pimiento verde', 80],
      ['Cebolla', 50],
      ['Aceite de oliva', 8],
    ],
    steps: [
      'Hornea la patata en rodajas con la cebolla y el pimiento, el aceite y sal a 200 °C 20 minutos.',
      'Añade el lomo encima y hornea 10–12 minutos más.',
    ],
  },
  {
    key: 'bandeja-pollo-verduras',
    name: 'Bandeja de pollo y verduras al horno',
    meals: ['comida', 'cena'],
    servings: 2,
    minutes: 45,
    tags: ['Alto en proteína', 'Para varios días'],
    ingredients: [
      ['Contramuslo de pollo sin piel (crudo)', 300],
      ['Patata (cruda)', 300],
      ['Calabacín', 200],
      ['Cebolla', 100],
      ['Pimiento rojo', 100],
      ['Aceite de oliva', 15],
    ],
    steps: [
      'Corta las verduras en trozos y mézclalas con el aceite, sal, pimentón y orégano.',
      'Pon el pollo encima y hornea a 200 °C unos 40 minutos, dando la vuelta a mitad.',
    ],
  },
  {
    key: 'ensalada-caballa-arroz',
    name: 'Ensalada de arroz con caballa',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 15,
    tags: ['Omega 3', 'Para llevar'],
    ingredients: [
      ['Arroz blanco (crudo)', 70],
      ['Caballa en aceite en lata (escurrida)', 80],
      ['Maíz dulce en lata', 50],
      ['Tomate', 100],
      ['Lechuga', 50],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Cuece el arroz y enfríalo.',
      'Mezcla con la caballa desmigada, el maíz, el tomate y la lechuga. Aliña.',
    ],
  },
  {
    key: 'bacalao-tomate-patata',
    name: 'Bacalao con tomate y patata',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 30,
    tags: ['Bajo en grasa', 'Alto en proteína'],
    ingredients: [
      ['Bacalao (crudo)', 200],
      ['Patata (cruda)', 200],
      ['Tomate triturado', 150],
      ['Cebolla', 60],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece la patata en rodajas 10 minutos.',
      'Pocha la cebolla, añade el tomate y cocina 8 minutos.',
      'Pon el bacalao y la patata en la salsa, tapa y cocina 8 minutos.',
    ],
  },
  {
    key: 'espaguetis-gambas-calabacin',
    name: 'Espaguetis con gambas y calabacín',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína', 'Rápido'],
    ingredients: [
      ['Pasta (cruda)', 80],
      ['Gambas o langostinos (cocidos)', 120],
      ['Calabacín', 150],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece la pasta.',
      'Saltea ajo laminado y una guindilla en el aceite, añade el calabacín en tiras y luego las gambas.',
      'Mezcla con la pasta y un poco de agua de cocción.',
    ],
  },
  {
    key: 'poke-salmon',
    name: 'Poke bowl de salmón',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 20,
    tags: ['Omega 3'],
    ingredients: [
      ['Arroz blanco (crudo)', 70],
      ['Salmón (crudo)', 120],
      ['Aguacate', 40],
      ['Pepino', 60],
      ['Zanahoria', 40],
      ['Maíz dulce en lata', 30],
    ],
    steps: [
      'Cuece el arroz y alíñalo con un poco de vinagre de arroz.',
      'Haz el salmón a la plancha en dados (o usa salmón congelado previamente si lo comes crudo).',
      'Monta el bol con todo y un poco de salsa de soja y sésamo.',
    ],
  },
  {
    key: 'albondigas-tomate-arroz',
    name: 'Albóndigas en salsa de tomate con arroz',
    meals: ['comida'],
    servings: 2,
    minutes: 35,
    tags: ['Alto en proteína', 'Para varios días'],
    ingredients: [
      ['Carne picada de ternera 5% grasa (cruda)', 300],
      ['Clara de huevo', 66],
      ['Cebolla', 80],
      ['Tomate triturado', 300],
      ['Arroz blanco (crudo)', 140],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Mezcla la carne con la clara, ajo, perejil y sal. Forma albóndigas.',
      'Dóralas en el aceite y sácalas. Pocha la cebolla y añade el tomate.',
      'Cuece las albóndigas en la salsa 15 minutos. Sirve con el arroz cocido.',
    ],
  },
  {
    key: 'pollo-limon-judias',
    name: 'Pollo al limón con judías verdes y patata',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 25,
    tags: ['Alto en proteína', 'Bajo en grasa'],
    ingredients: [
      ['Pechuga de pollo (cruda)', 150],
      ['Judías verdes', 200],
      ['Patata (cruda)', 150],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece las judías y la patata 15 minutos.',
      'Haz el pollo a la plancha con el aceite, ajo y el zumo de medio limón.',
    ],
  },
  {
    key: 'salteado-tofu',
    name: 'Salteado de tofu y verduras con arroz',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 20,
    tags: ['Vegetariana'],
    ingredients: [
      ['Tofu', 200],
      ['Arroz blanco (crudo)', 70],
      ['Brócoli', 100],
      ['Pimiento rojo', 80],
      ['Zanahoria', 60],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece el arroz. Seca el tofu con papel y córtalo en dados.',
      'Dora el tofu en el aceite, añade las verduras y saltea 5 minutos a fuego fuerte.',
      'Termina con salsa de soja y jengibre si tienes.',
    ],
  },

  // ---- Cenas ----
  {
    key: 'tacos-pavo',
    name: 'Tacos de pavo con guacamole',
    meals: ['cena'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína'],
    ingredients: [
      ['Tortilla de trigo (wrap)', 120],
      ['Pechuga de pavo (cruda)', 150],
      ['Pimiento rojo', 80],
      ['Cebolla', 50],
      ['Aguacate', 50],
      ['Tomate', 60],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Saltea el pavo en tiras con el pimiento, la cebolla, comino y pimentón.',
      'Machaca el aguacate con el tomate picado, sal y limón.',
      'Rellena las tortillas calientes.',
    ],
  },
  {
    key: 'pizza-wrap',
    name: 'Pizza rápida en base de wrap',
    meals: ['cena'],
    servings: 1,
    minutes: 12,
    tags: ['Rápido'],
    ingredients: [
      ['Tortilla de trigo (wrap)', 60],
      ['Tomate triturado', 50],
      ['Mozzarella', 60],
      ['Jamón cocido', 50],
      ['Champiñones', 50],
    ],
    steps: [
      'Extiende el tomate con orégano sobre la tortilla.',
      'Añade la mozzarella, el jamón y los champiñones laminados.',
      'Hornea a 220 °C 8 minutos, o en sartén tapada a fuego medio.',
    ],
  },
  {
    key: 'tostas-sardinas',
    name: 'Tostas de sardinas con tomate',
    meals: ['cena', 'merienda'],
    servings: 1,
    minutes: 5,
    tags: ['Omega 3', 'Rápido', 'Sin cocinar'],
    ingredients: [
      ['Pan integral', 80],
      ['Sardinas en aceite en lata', 85],
      ['Tomate', 100],
    ],
    steps: ['Tuesta el pan, pon el tomate en rodajas y las sardinas escurridas encima.'],
  },
  {
    key: 'pisto-huevo',
    name: 'Pisto con huevo',
    meals: ['cena', 'comida'],
    servings: 2,
    minutes: 35,
    tags: ['Vegetariana'],
    ingredients: [
      ['Calabacín', 300],
      ['Berenjena', 200],
      ['Pimiento rojo', 150],
      ['Cebolla', 150],
      ['Tomate triturado', 300],
      ['Huevo', 220],
      ['Aceite de oliva', 20],
      ['Pan integral', 120],
    ],
    steps: [
      'Pocha la cebolla y el pimiento en el aceite 10 minutos.',
      'Añade la berenjena y el calabacín en dados y cocina 10 minutos más.',
      'Incorpora el tomate y deja reducir 10 minutos.',
      'Haz huecos, casca los huevos y tapa hasta que cuajen. Acompaña con el pan.',
    ],
  },
  {
    key: 'crema-calabaza',
    name: 'Crema de calabaza y zanahoria',
    meals: ['cena'],
    servings: 3,
    minutes: 30,
    tags: ['Vegetariana', 'Bajo en calorías', 'Para varios días'],
    ingredients: [
      ['Calabaza', 600],
      ['Zanahoria', 150],
      ['Cebolla', 150],
      ['Patata (cruda)', 200],
      ['Aceite de oliva', 15],
      ['Queso fresco batido 0%', 150],
    ],
    steps: [
      'Rehoga la cebolla en el aceite y añade la calabaza, la zanahoria y la patata troceadas.',
      'Cubre justo con agua y cuece 20 minutos.',
      'Tritura con el queso batido hasta que quede fina. Ajusta de sal.',
    ],
  },
  {
    key: 'tortilla-patata-ligera',
    name: 'Tortilla de patata ligera',
    meals: ['cena', 'comida'],
    servings: 2,
    minutes: 30,
    tags: ['Vegetariana'],
    ingredients: [
      ['Patata (cruda)', 300],
      ['Huevo', 220],
      ['Clara de huevo', 132],
      ['Cebolla', 100],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece o haz al microondas la patata en láminas finas con la cebolla (8–10 minutos, tapada).',
      'Mézclalas con los huevos y las claras batidos y sal.',
      'Cuaja en sartén antiadherente con el aceite, 4 minutos por cada lado.',
    ],
  },
  {
    key: 'ensalada-lentejas',
    name: 'Ensalada de lentejas con atún y huevo',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 12,
    tags: ['Alta en fibra', 'Para llevar'],
    ingredients: [
      ['Lentejas cocidas (bote, escurridas)', 200],
      ['Tomate', 100],
      ['Pimiento rojo', 50],
      ['Cebolla', 30],
      ['Huevo', 55],
      ['Atún al natural en lata (escurrido)', 56],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Enjuaga las lentejas y cuece el huevo 10 minutos.',
      'Pica las verduras y mezcla todo. Aliña con aceite, vinagre y sal.',
    ],
  },
  {
    key: 'judias-patata-huevo',
    name: 'Judías verdes con patata y huevo',
    meals: ['cena', 'comida'],
    servings: 1,
    minutes: 20,
    tags: ['Vegetariana'],
    ingredients: [
      ['Judías verdes', 250],
      ['Patata (cruda)', 200],
      ['Huevo', 110],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Cuece las judías y la patata en trozos 15 minutos. Cuece los huevos 10 minutos.',
      'Escurre y aliña con el aceite (puedes sofreír un ajo en él) y pimentón.',
    ],
  },
  {
    key: 'coliflor-gratinada',
    name: 'Coliflor gratinada con jamón',
    meals: ['cena'],
    servings: 2,
    minutes: 30,
    tags: ['Bajo en calorías', 'Alto en proteína'],
    ingredients: [
      ['Coliflor', 400],
      ['Queso fresco batido 0%', 150],
      ['Mozzarella', 60],
      ['Jamón cocido', 80],
    ],
    steps: [
      'Cuece la coliflor en ramilletes 8 minutos y escúrrela bien.',
      'Ponla en una fuente con el jamón en tiras y cubre con el queso batido con nuez moscada.',
      'Pon la mozzarella encima y gratina 10 minutos.',
    ],
  },
  {
    key: 'sopa-pollo-fideos',
    name: 'Sopa de pollo con fideos y verduras',
    meals: ['cena'],
    servings: 2,
    minutes: 30,
    tags: ['Alto en proteína', 'Bajo en grasa'],
    ingredients: [
      ['Pechuga de pollo (cruda)', 250],
      ['Pasta (cruda)', 100],
      ['Zanahoria', 150],
      ['Puerro', 150],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Rehoga el puerro y la zanahoria picados en el aceite.',
      'Añade 1,2 litros de agua y el pollo entero. Cuece 15 minutos, saca el pollo y desmenúzalo.',
      'Cuece los fideos en el caldo 5 minutos y vuelve a poner el pollo.',
    ],
  },
  {
    key: 'arroz-cubana-fit',
    name: 'Arroz a la cubana con huevo',
    meals: ['comida', 'cena'],
    servings: 1,
    minutes: 20,
    tags: ['Vegetariana'],
    ingredients: [
      ['Arroz blanco (crudo)', 80],
      ['Huevo', 110],
      ['Tomate frito', 80],
      ['Aceite de oliva', 5],
    ],
    steps: [
      'Cuece el arroz.',
      'Haz los huevos a la plancha con el aceite.',
      'Sirve el arroz con el tomate caliente y los huevos.',
    ],
  },
  {
    key: 'repollo-salteado-lomo',
    name: 'Repollo salteado con lomo',
    meals: ['cena', 'comida'],
    servings: 1,
    minutes: 15,
    tags: ['Alto en proteína', 'Bajo en calorías'],
    ingredients: [
      ['Repollo', 250],
      ['Lomo de cerdo (crudo)', 130],
      ['Zanahoria', 60],
      ['Aceite de oliva', 10],
    ],
    steps: [
      'Corta el repollo en tiras finas y la zanahoria en bastones.',
      'Dora el lomo en tiras con el aceite y sácalo.',
      'Saltea las verduras a fuego fuerte 6 minutos con ajo y pimentón, y vuelve a poner el lomo.',
    ],
  },

  // ---- Meriendas y picoteo ----
  {
    key: 'hummus-crudites',
    name: 'Hummus con palitos de verdura',
    meals: ['snacks', 'merienda'],
    servings: 1,
    minutes: 5,
    tags: ['Vegetariana', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Hummus', 60],
      ['Zanahoria', 100],
      ['Pepino', 100],
      ['Tortitas de arroz', 20],
    ],
    steps: ['Corta la zanahoria y el pepino en bastones y moja en el hummus.'],
  },
  {
    key: 'tortitas-arroz-pavo',
    name: 'Tortitas de arroz con queso batido y pavo',
    meals: ['snacks', 'merienda'],
    servings: 1,
    minutes: 3,
    tags: ['Alto en proteína', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Tortitas de arroz', 30],
      ['Queso fresco batido 0%', 60],
      ['Fiambre de pechuga de pavo', 45],
    ],
    steps: ['Unta las tortitas con el queso batido y pon el pavo encima.'],
  },
  {
    key: 'manzana-cacahuete-yogur',
    name: 'Manzana con crema de cacahuete y yogur',
    meals: ['snacks', 'merienda'],
    servings: 1,
    minutes: 3,
    tags: ['Vegetariana', 'Sin cocinar', 'Rápido'],
    ingredients: [
      ['Manzana', 180],
      ['Crema de cacahuete', 20],
      ['Yogur natural desnatado', 125],
    ],
    steps: ['Corta la manzana en gajos y mójalos en el yogur mezclado con la crema de cacahuete.'],
  },
];

export const findRecipe = (key: string) => RECIPES.find((r) => r.key === key);

/** Grams of one serving. */
export const servingGrams = (r: Recipe) =>
  r.ingredients.reduce((sum, [, g]) => sum + g, 0) / r.servings;

/** Macros of one serving, from the built-in food database. */
export function recipePerServing(r: Recipe): Macros {
  const total = sumMacros(
    r.ingredients.map(([name, grams]) => {
      const food = findBaseFood(name);
      if (!food) throw new Error(`Unknown ingredient "${name}" in recipe ${r.key}`);
      return macrosFor(food, grams);
    }),
  );
  return {
    kcal: total.kcal / r.servings,
    protein: total.protein / r.servings,
    carbs: total.carbs / r.servings,
    fat: total.fat / r.servings,
  };
}

/** Per-100 g values of a serving, so a recipe can be logged like any food. */
export function recipePer100(r: Recipe): Macros {
  const m = recipePerServing(r);
  const g = servingGrams(r);
  return {
    kcal: (m.kcal * 100) / g,
    protein: (m.protein * 100) / g,
    carbs: (m.carbs * 100) / g,
    fat: (m.fat * 100) / g,
  };
}

/** Your version of recipes: ingredients with other amounts, or some removed. */
export type RecipeCustomizations = Record<string, Ingredient[]>;

/** The recipe with your changes applied (ignored if they are empty or invalid). */
export function applyCustomization(r: Recipe, custom?: RecipeCustomizations): Recipe {
  const mine = custom?.[r.key];
  if (!Array.isArray(mine) || mine.length === 0) return r;
  const valid = mine.filter(
    ([name, grams]) => findBaseFood(name) !== undefined && typeof grams === 'number' && grams > 0,
  );
  return valid.length > 0 ? { ...r, ingredients: valid } : r;
}

export type RecipeCard = Recipe & { perServing: Macros; cost: number | null; customized: boolean };

let original: RecipeCard[] | undefined;
/** Recipes with their per-serving macros and cost, with your changes applied. */
export function recipesWithMacros(custom?: RecipeCustomizations): RecipeCard[] {
  const card = (r: Recipe): RecipeCard => {
    const mine = applyCustomization(r, custom);
    return {
      ...mine,
      perServing: recipePerServing(mine),
      cost: recipeCost(mine),
      customized: mine !== r,
    };
  };
  if (!custom || Object.keys(custom).length === 0) return (original ??= RECIPES.map(card));
  return RECIPES.map(card);
}

/** Estimated cost of one serving in euros, or null if a price is missing. */
export function recipeCost(r: Recipe): number | null {
  let total = 0;
  for (const [name, grams] of r.ingredients) {
    const price = PRICE_PER_KG[name];
    if (price === undefined) return null;
    total += (grams / 1000) * price;
  }
  return total / r.servings;
}

/** A serving that costs at most this is shown as cheap. */
export const CHEAP_MAX_EUR = 1.5;

/** Ingredients for `people` people (the recipe's grams are for `r.servings`). */
export function scaleIngredients(r: Recipe, people: number): Ingredient[] {
  return r.ingredients.map(([name, grams]) => [name, roundGrams((grams / r.servings) * people)]);
}

/** Round to a sensible kitchen amount: 1 g under 20 g, 5 g under 200 g, then 10 g. */
export function roundGrams(g: number): number {
  const step = g < 20 ? 1 : g < 200 ? 5 : 10;
  return Math.max(1, Math.round(g / step) * step);
}
