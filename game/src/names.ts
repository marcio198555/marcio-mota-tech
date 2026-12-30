// 5.0: the names of the players in the online duel. Nobody types one: everybody gets a little word from this list and can
// take another one. Only its number travels, so nothing rude, nothing private and no message can ever come with it.
// The list may only grow at its end (the numbers stay what they are). Words that most languages know, nothing that is a
// toy of the game, a real person or a known character.

export const NAMES: readonly string[] = [
  // sweet and good
  'Caramel', 'Praline', 'Nougat', 'Toffee', 'Truffle', 'Biscuit', 'Cookie', 'Brioche', 'Waffle', 'Muffin', 'Crumble', 'Sorbet', 'Mochi', 'Vanilla', 'Cocoa', 'Mocha', 'Chai', 'Marzipan',
  'Pistachio', 'Almond', 'Cashew', 'Ginger', 'Pepper', 'Paprika', 'Saffron', 'Cinnamon', 'Nutmeg', 'Basil', 'Olive', 'Mango', 'Kiwi', 'Lychee', 'Clementine', 'Peanut', 'Popcorn', 'Pretzel', 'Noodle',
  // stones and colours
  'Amber', 'Coral', 'Opal', 'Topaz', 'Jasper', 'Onyx', 'Pearl', 'Quartz', 'Indigo', 'Azur', 'Scarlet', 'Cobalt',
  // the sky
  'Comet', 'Nova', 'Orion', 'Vega', 'Lyra', 'Atlas', 'Cosmo', 'Astro', 'Eclipse', 'Aurora', 'Meteor', 'Galaxy', 'Zenith', 'Stardust', 'Moonbeam', 'Sunny', 'Breeze', 'Zephyr', 'Thunder', 'Drizzle',
  // music
  'Tango', 'Samba', 'Mambo', 'Salsa', 'Polka', 'Bongo', 'Banjo', 'Tempo', 'Melody', 'Echo', 'Allegro', 'Presto', 'Rondo', 'Jingle', 'Maraca',
  // outside
  'Willow', 'Maple', 'Juniper', 'Cedar', 'Bamboo', 'Acorn', 'Pebble', 'Fern', 'Moss', 'Thistle', 'River', 'Canyon', 'Lagoon', 'Tundra', 'Savanna', 'Summit', 'Geyser', 'Magma',
  // things and games
  'Pixel', 'Domino', 'Zigzag', 'Yoyo', 'Confetti', 'Origami', 'Marble', 'Button', 'Ribbon', 'Pompom', 'Mitten', 'Compass', 'Anchor', 'Lantern', 'Turbo', 'Bravo', 'Rapido', 'Safari', 'Nomad', 'Ninja',
  'Pirate', 'Viking', 'Yeti', 'Wizard', 'Scout',
];

/** The name with this number (whatever number comes in). */
export function nameAt(n: unknown): string {
  const i = Math.floor(Number(n));
  return NAMES[Number.isFinite(i) && i >= 0 ? i % NAMES.length : 0];
}
