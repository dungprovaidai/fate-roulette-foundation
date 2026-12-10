const images = import.meta.glob<string>(['../../assets/characters/*/v001/portrait.png', '../../assets/characters/*/v001/design-sheet.png'], { eager: true, query: '?url', import: 'default' });
export const characterImage = (id: string, kind: 'portrait' | 'design-sheet') => images[`../../assets/characters/${id}/v001/${kind}.png`];
