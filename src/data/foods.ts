import type { Macros } from '../db/types';

/**
 * Built-in foods: common in Spain, values per 100 g (edible portion).
 * Approximate figures from public food composition tables; brands vary.
 */
export interface BaseFood extends Macros {
  key: string;
  name: string;
  category: FoodCategory;
  servingG?: number;
  servingLabel?: string;
}

export const FOOD_CATEGORIES = [
  'Carne y pescado',
  'Huevos y lácteos',
  'Cereales, pan y legumbres',
  'Fruta',
  'Verdura',
  'Grasas y frutos secos',
  'Bebidas y otros',
  'Platos y snacks',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

// [name, kcal, protein, carbs, fat, servingG?, servingLabel?]
type Row = [string, number, number, number, number, number?, string?];

const ROWS: Record<FoodCategory, Row[]> = {
  'Carne y pescado': [
    ['Pechuga de pollo (cruda)', 110, 23, 0, 1.5, 150, '1 filete'],
    ['Pechuga de pollo a la plancha', 165, 31, 0, 3.6, 120, '1 filete'],
    ['Contramuslo de pollo sin piel (crudo)', 121, 19.7, 0, 4.7, 100, '1 contramuslo'],
    ['Pechuga de pavo (cruda)', 105, 24, 0, 1, 150, '1 filete'],
    ['Fiambre de pechuga de pavo', 100, 19, 2, 1.5, 15, '1 loncha'],
    ['Ternera magra (cruda)', 130, 21, 0, 5, 150, '1 filete'],
    ['Carne picada de ternera 5% grasa (cruda)', 125, 21, 0, 5, 125],
    ['Carne picada mixta (cruda)', 250, 17, 0, 20, 125],
    ['Hamburguesa de ternera (cruda)', 230, 17, 3, 17, 110, '1 hamburguesa'],
    ['Lomo de cerdo (crudo)', 143, 21, 0, 6.5, 150, '1 filete'],
    ['Solomillo de cerdo (crudo)', 120, 21, 0, 4, 150],
    ['Jamón serrano', 240, 31, 0, 13, 30, '2 lonchas'],
    ['Jamón cocido', 110, 18, 1.5, 3.5, 30, '2 lonchas'],
    ['Lomo embuchado', 260, 40, 1, 11, 30],
    ['Chorizo', 455, 24, 2, 38, 30],
    ['Salmón (crudo)', 208, 20, 0, 13, 150, '1 lomo'],
    ['Merluza (cruda)', 80, 17, 0, 1.2, 150, '1 filete'],
    ['Bacalao (crudo)', 82, 18, 0, 0.7, 150],
    ['Dorada (cruda)', 96, 20, 0, 1.7, 150],
    ['Atún al natural en lata (escurrido)', 110, 25, 0, 1, 56, '1 lata'],
    ['Atún en aceite en lata (escurrido)', 190, 26, 0, 9, 56, '1 lata'],
    ['Sardinas en aceite en lata', 210, 24, 0, 12, 85, '1 lata'],
    ['Caballa en aceite en lata (escurrida)', 230, 23, 0, 15, 80, '1 lata'],
    ['Gambas o langostinos (cocidos)', 100, 21, 0, 1.5, 100],
    ['Calamar (crudo)', 92, 16, 3, 1.4, 150],
    ['Mejillones (cocidos)', 172, 24, 7, 4.5, 100],
    ['Surimi', 99, 7.6, 15, 0.9, 50, '3 palitos'],
  ],
  'Huevos y lácteos': [
    ['Huevo', 143, 12.6, 0.7, 9.5, 55, '1 huevo'],
    ['Clara de huevo', 52, 11, 0.7, 0.2, 33, '1 clara'],
    ['Leche entera', 63, 3.1, 4.7, 3.6, 250, '1 vaso'],
    ['Leche semidesnatada', 46, 3.2, 4.7, 1.6, 250, '1 vaso'],
    ['Leche desnatada', 35, 3.4, 4.9, 0.2, 250, '1 vaso'],
    ['Bebida de avena', 45, 1, 6.5, 1.5, 250, '1 vaso'],
    ['Bebida de soja sin azúcar', 33, 3.3, 0.5, 1.8, 250, '1 vaso'],
    ['Yogur natural', 61, 3.5, 4.7, 3.3, 125, '1 yogur'],
    ['Yogur natural desnatado', 42, 4.3, 5.6, 0.1, 125, '1 yogur'],
    ['Yogur griego natural', 120, 3.5, 4, 10, 125, '1 yogur'],
    ['Yogur proteico o skyr natural', 63, 11, 4, 0.2, 150, '1 tarrina'],
    ['Queso fresco batido 0%', 46, 8, 3.6, 0.2, 125],
    ['Requesón', 96, 12, 3.5, 4, 100],
    ['Queso fresco tipo Burgos', 175, 12, 3, 13, 60, '1 porción'],
    ['Queso fresco tipo Burgos 0%', 85, 13, 4, 1, 60, '1 porción'],
    ['Queso semicurado', 370, 25, 0.5, 30, 30, '2 lonchas'],
    ['Queso curado', 400, 30, 0.5, 31, 30],
    ['Queso en lonchas tipo gouda', 360, 25, 0, 29, 20, '1 loncha'],
    ['Mozzarella', 250, 18, 2, 19, 125, '1 bola'],
    ['Queso parmesano', 392, 36, 3, 26, 10, '1 cucharada rallado'],
    ['Mantequilla', 740, 0.7, 0.6, 82, 10],
    ['Nata para cocinar (18%)', 195, 2.5, 4, 18, 50],
    ['Proteína whey en polvo', 380, 78, 7, 5, 30, '1 cacito'],
  ],
  'Cereales, pan y legumbres': [
    ['Arroz blanco (crudo)', 360, 7, 79, 0.6, 75, '1 ración'],
    ['Arroz blanco (cocido)', 130, 2.7, 28, 0.3, 200, '1 plato'],
    ['Arroz integral (crudo)', 360, 7.5, 76, 2.7, 75, '1 ración'],
    ['Pasta (cruda)', 355, 12.5, 71, 1.5, 80, '1 ración'],
    ['Pasta (cocida)', 158, 5.8, 31, 0.9, 200, '1 plato'],
    ['Pasta integral (cruda)', 340, 13, 66, 2.5, 80, '1 ración'],
    ['Copos de avena', 372, 13.5, 59, 7, 50],
    ['Pan blanco (barra)', 270, 9, 54, 1.5, 60, '1 trozo'],
    ['Pan integral', 245, 10, 43, 3.4, 60, '1 trozo'],
    ['Pan de molde', 265, 8, 47, 4, 27, '1 rebanada'],
    ['Pan de molde integral', 250, 10, 41, 4, 30, '1 rebanada'],
    ['Tortitas de arroz', 385, 8, 81, 3, 8, '1 tortita'],
    ['Tortilla de trigo (wrap)', 310, 8.5, 52, 7, 60, '1 tortilla'],
    ['Patata (cruda)', 77, 2, 17, 0.1, 200, '1 patata'],
    ['Patata cocida', 87, 2, 20, 0.1, 200],
    ['Boniato (crudo)', 86, 1.6, 20, 0.1, 200, '1 boniato'],
    ['Quinoa (cruda)', 368, 14, 64, 6, 60],
    ['Cuscús (crudo)', 376, 13, 77, 0.6, 60],
    ['Garbanzos cocidos (bote, escurridos)', 120, 7, 16, 2.4, 150],
    ['Lentejas cocidas (bote, escurridas)', 95, 7, 13, 0.6, 150],
    ['Alubias cocidas (bote, escurridas)', 95, 6.5, 13, 0.5, 150],
    ['Lentejas (secas)', 310, 24, 48, 1.5, 70],
    ['Garbanzos (secos)', 340, 20, 50, 5.5, 70],
    ['Alubias (secas)', 300, 22, 45, 1.5, 70],
    ['Tofu', 120, 13, 2, 7, 125],
    ['Cereales de desayuno tipo copos de maíz', 380, 7, 84, 1, 30],
    ['Muesli', 365, 10, 62, 7, 40],
  ],
  Fruta: [
    ['Plátano', 90, 1.2, 20, 0.3, 120, '1 plátano'],
    ['Manzana', 52, 0.3, 12, 0.2, 180, '1 manzana'],
    ['Pera', 57, 0.4, 13, 0.1, 170, '1 pera'],
    ['Naranja', 47, 0.9, 10, 0.1, 180, '1 naranja'],
    ['Mandarina', 53, 0.8, 12, 0.3, 80, '1 mandarina'],
    ['Fresas', 32, 0.7, 6, 0.3, 150, '1 bol'],
    ['Arándanos', 57, 0.7, 12, 0.3, 100],
    ['Uvas', 69, 0.7, 16, 0.2, 150],
    ['Kiwi', 61, 1.1, 12, 0.5, 75, '1 kiwi'],
    ['Melón', 34, 0.8, 7.5, 0.2, 200, '1 tajada'],
    ['Sandía', 30, 0.6, 7, 0.2, 250, '1 tajada'],
    ['Piña', 50, 0.5, 11.5, 0.1, 150],
    ['Mango', 60, 0.8, 14, 0.4, 150],
    ['Melocotón', 39, 0.9, 9, 0.3, 150, '1 melocotón'],
    ['Aguacate', 160, 2, 1.8, 15, 100, '½ aguacate'],
    ['Dátiles', 280, 2.5, 66, 0.4, 8, '1 dátil'],
    ['Pasas', 300, 3, 70, 0.5, 30],
  ],
  Verdura: [
    ['Lechuga', 15, 1.4, 1.5, 0.2, 100],
    ['Tomate', 18, 0.9, 3.5, 0.2, 120, '1 tomate'],
    ['Pepino', 15, 0.7, 3, 0.1, 150],
    ['Zanahoria', 41, 0.9, 8, 0.2, 80, '1 zanahoria'],
    ['Cebolla', 40, 1.1, 8, 0.1, 100, '½ cebolla'],
    ['Pimiento rojo', 31, 1, 5, 0.3, 150],
    ['Pimiento verde', 20, 0.9, 3.5, 0.2, 150],
    ['Calabacín', 17, 1.2, 2.5, 0.3, 200],
    ['Berenjena', 25, 1, 4.5, 0.2, 200],
    ['Brócoli', 34, 2.8, 4, 0.4, 150],
    ['Coliflor', 25, 1.9, 3, 0.3, 150],
    ['Espinacas', 23, 2.9, 1.5, 0.4, 100],
    ['Judías verdes', 31, 1.8, 4.5, 0.2, 150],
    ['Champiñones', 22, 3.1, 2, 0.3, 100],
    ['Espárragos verdes', 20, 2.2, 2, 0.1, 100],
    ['Guisantes', 81, 5.4, 10, 0.4, 100],
    ['Maíz dulce en lata', 86, 3.2, 15, 1.2, 80],
    ['Calabaza', 26, 1, 6, 0.1, 200],
    ['Puerro', 30, 1.5, 5, 0.3, 100],
    ['Repollo', 25, 1.3, 4, 0.2, 150],
    ['Tomate triturado', 32, 1.4, 5, 0.3, 100],
    ['Gazpacho', 40, 0.8, 3.5, 2.6, 250, '1 vaso'],
  ],
  'Grasas y frutos secos': [
    ['Aceite de oliva', 884, 0, 0, 100, 10, '1 cucharada'],
    ['Almendras', 579, 21, 9.5, 50, 30, '1 puñado'],
    ['Nueces', 654, 15, 7, 65, 30, '1 puñado'],
    ['Cacahuetes', 567, 26, 8, 49, 30, '1 puñado'],
    ['Crema de cacahuete', 590, 25, 12, 50, 15, '1 cucharada'],
    ['Pistachos', 560, 20, 18, 45, 30, '1 puñado'],
    ['Anacardos', 553, 18, 30, 44, 30, '1 puñado'],
    ['Semillas de chía', 450, 17, 8, 31, 15, '1 cucharada'],
    ['Aceitunas', 145, 1, 1, 15, 30],
    ['Chocolate negro 85%', 590, 10, 20, 48, 20, '2 onzas'],
    ['Mayonesa', 680, 1, 1, 75, 15, '1 cucharada'],
  ],
  'Bebidas y otros': [
    ['Azúcar', 400, 0, 100, 0, 8, '1 sobre'],
    ['Miel', 304, 0.3, 82, 0, 15, '1 cucharada'],
    ['Mermelada', 250, 0.4, 60, 0.1, 20],
    ['Cacao soluble azucarado', 380, 5, 81, 3, 15, '1 cucharada'],
    ['Zumo de naranja', 45, 0.7, 10, 0.2, 200, '1 vaso'],
    ['Cerveza', 43, 0.5, 3.6, 0, 330, '1 lata'],
    ['Vino tinto', 85, 0.1, 2.6, 0, 150, '1 copa'],
    ['Refresco de cola', 42, 0, 10.6, 0, 330, '1 lata'],
    ['Hummus', 170, 7, 12, 10, 50],
    ['Tomate frito', 80, 1.5, 11, 3.5, 50],
    ['Ketchup', 112, 1.2, 26, 0.1, 15, '1 cucharada'],
  ],
  'Platos y snacks': [
    ['Tortilla de patatas', 180, 6, 13, 12, 150, '1 pincho'],
    ['Pizza margarita', 260, 11, 32, 9.5, 100, '1 porción'],
    ['Croquetas', 225, 6, 22, 13, 30, '1 croqueta'],
    ['Patatas fritas de bolsa', 536, 6, 50, 34, 30],
    ['Galletas tipo María', 440, 7, 72, 13, 6, '1 galleta'],
    ['Croissant', 406, 8, 45, 21, 60, '1 croissant'],
    ['Barrita de proteínas', 360, 30, 35, 12, 60, '1 barrita'],
  ],
};

/** "Pechuga de pollo (cruda)" → "pechuga-de-pollo-cruda" */
export function slug(s: string): string {
  return s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const BASE_FOODS: BaseFood[] = Object.entries(ROWS).flatMap(([category, rows]) =>
  rows.map(([name, kcal, protein, carbs, fat, servingG, servingLabel]) => ({
    key: slug(name),
    name,
    category: category as FoodCategory,
    kcal,
    protein,
    carbs,
    fat,
    servingG,
    servingLabel,
  })),
);

const BY_NAME = new Map(BASE_FOODS.map((f) => [f.name, f]));
const BY_KEY = new Map(BASE_FOODS.map((f) => [f.key, f]));

export const findBaseFood = (name: string) => BY_NAME.get(name);
export const baseFoodByKey = (key: string) => BY_KEY.get(key);
