// Les personnages jouables : morphologie, teint, coiffure. Données pures, sans rendu : lues aussi par le serveur et les tests.
// Aucun effet sur le combat : tous ont la même zone de touche et les mêmes règles.
export type Hair = 'buzz' | 'short' | 'side' | 'bun' | 'ponytail' | 'braids' | 'bob';
export type Character = {
  id: string; name: string; desc: string; female: boolean;
  skin: number; hair: number; style: Hair; beard: '' | 'stubble' | 'full';
  height: number; // taille relative
  build: number;  // carrure relative
};
const c = (id: string, name: string, female: boolean, skin: number, hair: number, style: Hair, beard: Character['beard'], height: number, build: number, desc: string): Character =>
  ({ id, name, desc, female, skin, hair, style, beard, height, build });
export const CHARACTERS: Character[] = [
  c('marcus', 'Marcus', false, 0x8d5a39, 0x15100c, 'short', 'full', 1.01, 1.07, 'Vétéran à la carrure large, barbe courte.'),
  c('awa', 'Awa', true, 0x6e4129, 0x100c0a, 'braids', '', .965, .98, 'Éclaireuse, tresses attachées.'),
  c('lucas', 'Lucas', false, 0xc48c68, 0x4a2f1b, 'side', 'stubble', 1.0, .97, 'Tireur élancé, cheveux châtains.'),
  c('elena', 'Elena', true, 0xc9956f, 0x3d2414, 'ponytail', '', .955, .96, 'Infanterie, queue de cheval.'),
  c('idriss', 'Idriss', false, 0x593522, 0x0d0a08, 'buzz', '', 1.025, 1.02, 'Grand, crâne presque rasé.'),
  c('mei', 'Mei', true, 0xbd8a64, 0x0f0c0d, 'bob', '', .945, .95, 'Opératrice, carré court.'),
];
export const getCharacter = (id: unknown) => CHARACTERS.find(x => x.id === String(id).replace('body.', '')) ?? CHARACTERS[0];
