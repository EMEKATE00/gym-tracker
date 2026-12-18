import type { Macros, Meal } from '../db/types';
import { findBaseFood } from './foods';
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
    tags: ['Alto en proteína', 'Económica'],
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
    tags: ['Vegetariana', 'Económica', 'Alta en fibra'],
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

let withMacros: (Recipe & { perServing: Macros })[] | undefined;
/** Recipes with their per-serving macros (computed once). */
export function recipesWithMacros() {
  withMacros ??= RECIPES.map((r) => ({ ...r, perServing: recipePerServing(r) }));
  return withMacros;
}
