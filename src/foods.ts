import type { Food } from './types'

// Name, kcal, Eiweiß, Kohlenhydrate, Fett (pro 100 g), Portion, Portion in g, Barcode (optional)
const F: [string, number, number, number, number, string, number, string?][] = [
['Haferflocken',370,13.5,59,7,'Portion',50],['Müsli (ungesüßt)',360,10,62,6,'Schale',60],['Cornflakes',375,7,84,0.9,'Schale',40],
['Vollkornbrot',215,7,38,1.2,'Scheibe',50],['Toastbrot',265,8,49,3.5,'Scheibe',25],['Brötchen',270,9,53,1.5,'Stück',60],['Croissant',410,8,45,21,'Stück',60],['Tortilla-Wrap',310,8.5,52,7.5,'Stück',60],
['Reis (gekocht)',130,2.7,28,0.3,'Portion',200],['Reis (roh)',350,7,78,0.6,'Portion',70],['Nudeln (gekocht)',158,5.8,31,0.9,'Portion',250],['Nudeln (roh)',355,12.5,71,1.5,'Portion',100],['Vollkornnudeln (roh)',350,14,64,2.5,'Portion',100],
['Quinoa (gekocht)',120,4.4,21,1.9,'Portion',180],['Couscous (gekocht)',112,3.8,23,0.2,'Portion',180],['Kartoffeln (gekocht)',86,1.9,20,0.1,'Stück',100],['Süßkartoffel (gekocht)',86,1.6,20,0.1,'Stück',200],
['Apfel',52,0.3,14,0.2,'Stück',180],['Banane',89,1.1,23,0.3,'Stück',120],['Orange',47,0.9,12,0.1,'Stück',150],['Erdbeeren',32,0.7,7.7,0.3,'Schale',150],['Heidelbeeren',57,0.7,14,0.3,'Handvoll',80],['Weintrauben',69,0.7,18,0.2,'Handvoll',80],['Avocado',160,2,9,15,'Stück',150],
['Tomate',18,0.9,3.9,0.2,'Stück',100],['Gurke',15,0.7,3.6,0.1,'Stück',400],['Paprika',31,1,6,0.3,'Stück',150],['Karotte',41,0.9,10,0.2,'Stück',80],['Brokkoli',34,2.8,7,0.4,'Portion',200],['Spinat',23,2.9,3.6,0.4,'Portion',150],
['Kopfsalat',15,1.2,2.2,0.2,'Portion',80],['Zucchini',17,1.2,3.1,0.3,'Stück',250],['Zwiebel',40,1.1,9,0.1,'Stück',100],['Champignons',22,3.1,3.3,0.3,'Portion',150],['Mais (Dose)',82,2.9,15,1.2,'Dose',140],
['Milch 1,5 %',47,3.4,4.8,1.5,'Glas',200],['Milch 3,5 %',64,3.3,4.8,3.5,'Glas',200],['Hafermilch',46,1,6.7,1.5,'Glas',200],['Naturjoghurt 3,5 %',63,3.5,4.5,3.5,'Becher',150],['Griechischer Joghurt 10 %',125,5.5,4,10,'Becher',150],
['Skyr',63,11,4,0.2,'Becher',150],['Magerquark',67,12,4,0.2,'Becher',250],['Hüttenkäse',98,12,2.6,4.3,'Becher',200],['Gouda',356,25,0,28,'Scheibe',25],['Mozzarella',250,18,1,19,'Kugel',125],['Feta',264,14,4,21,'Packung',200],['Parmesan',400,35,0,28,'EL',8],
['Ei',155,13,1.1,11,'Stück',60],['Butter',741,0.7,0.6,83,'TL',5],
['Hähnchenbrust (roh)',110,23,0,1.5,'Stück',150],['Hähnchenbrust (gebraten)',165,31,0,3.6,'Stück',120],['Putenbrust (roh)',105,24,0,1,'Stück',150],['Rinderhack',215,20,0,15,'Packung',400],['Gemischtes Hack',260,18,0,21,'Packung',400],
['Rindersteak',150,22,0,6,'Stück',200],['Schweinefilet',105,21,0,2,'Portion',150],['Lachs',208,20,0,13,'Filet',125],['Thunfisch (Dose, im eigenen Saft)',116,26,0,1,'Dose',150],['Garnelen',80,18,0,1,'Portion',100],
['Kochschinken',110,19,1,3.5,'Scheibe',20],['Salami',390,22,1,33,'Scheibe',10],['Tofu',125,13,2,7,'Packung',200],['Linsen (gekocht)',116,9,20,0.4,'Portion',200],['Kichererbsen (Dose)',120,7,16,2.6,'Dose',240],['Kidneybohnen (Dose)',95,7,14,0.5,'Dose',250],
['Hummus',250,7,12,19,'EL',20],['Mandeln',600,22,6,52,'Handvoll',30],['Walnüsse',665,15,11,63,'Handvoll',30],['Erdnussbutter',600,25,13,50,'EL',15],['Chiasamen',490,17,8,31,'EL',12],
['Olivenöl',884,0,0,100,'EL',10],['Rapsöl',884,0,0,100,'EL',10],['Mayonnaise',680,1,1.5,75,'EL',15],['Ketchup',112,1,26,0.1,'EL',15],['Honig',304,0.3,82,0,'TL',10],['Marmelade',250,0.4,60,0.1,'TL',15],['Zucker',400,0,100,0,'TL',5],
['Zartbitterschokolade 70 %',560,8,33,43,'Riegel',10],['Vollmilchschokolade',535,7.5,57,30,'Riegel',10],['Gummibärchen',343,6.9,77,0.1,'Handvoll',25],['Kartoffelchips',535,6,50,34,'Handvoll',25],['Proteinriegel',350,30,35,10,'Stück',60],
['Pizza Margherita',241,10,30,9,'Pizza',350],['Proteinpulver (Whey)',380,78,6,5,'Messlöffel',30],
['Orangensaft',45,0.7,10,0.2,'Glas',200],['Cola',42,0,10.6,0,'Dose',330],['Bier',43,0.5,3.6,0,'Flasche',500],['Rotwein',85,0.1,2.6,0,'Glas',200],
// Ergänzungen (immer nur hinten anhängen, die IDs hängen an der Position)
['Donut glasiert (Lidl)',420,6,48,22,'Stück',58],['Käsestange (Lidl)',333,13,42,11,'Stück',90],['Kaiserbrötchen (Lidl)',270,9,53,2,'Stück',55],
['ESN Designer Whey Vanilla Milk',382,77,8,5.3,'Shake',30,'4250519647258'],
['Weizenmehl Type 405',343,10,71,1,'EL',10],
['Sanella (Margarine)',626,0.5,0.5,70,'EL',15],
['Nutella',539,6.3,57.5,30.9,'Portion',15,'3017620422003'],
]

export const BASE_FOODS: Food[] = F.map((a, i) => ({
  id: 'b' + i,
  n: a[0],
  v: [a[1], a[2], a[3], a[4]],
  pn: a[5],
  pg: a[6],
  barcode: a[7],
  builtin: true,
}))
