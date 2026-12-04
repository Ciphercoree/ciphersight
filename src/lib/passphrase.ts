/**
 * Diceware-style passphrase generator. It uses the Web Crypto CSPRNG with
 * rejection sampling, so every word is equally likely (no modulo bias).
 * Entropy is calculated from the real list size, never assumed.
 */

const WORDS = `
acorn admiral album alpine amber anchor angle anthem apple apricot arcade arch arctic arena armor arrow aspen atlas
attic aurora autumn avenue awning badge bagel bakery balcony bamboo banjo banner barley barrel basil basket beacon
beaver bedrock beetle bellow bench berry bicycle biscuit bison blanket blaze blossom bluff bonfire bookcase boulder
bramble breeze brick bridge brook bucket buffalo bugle bundle burrow butter cabin cactus caliber camel candle canoe
canyon caravan cargo carpet cascade castle cedar cellar chalk channel chapel cherry chimney cinder citrus clover
cobalt cocoa comet compass copper coral cotton cougar coyote crater crayon cricket crystal cupboard current cypress
dahlia daisy dawn delta denim desert diesel dolphin domino dragonfly drizzle dune eagle echo eclipse ember emerald
engine ermine falcon fathom feather fern ferry fiddle fig flannel flint forest fossil fountain fox frost galaxy
garnet garden gazebo geyser ginger glacier globe gondola granite grape gravel grove gull hammock harbor harvest
hazel heron hickory hollow honey horizon hornet iceberg igloo indigo island ivory jacket jasmine jetty juniper
kayak kernel kettle kiwi lagoon lantern larch lattice lava lemon lilac linen lobster locket lotus lumber lunar
magnet mango maple marble meadow melon mesa meteor mint mirror mitten monsoon mosaic moss muffin nectar nickel
nomad nutmeg oasis oatmeal ocean olive onyx opal orbit orchard otter oyster paddle pagoda palace panda paprika
parcel pebble pelican pepper pewter pickle pigeon pillow pine pistachio planet plaza plum polar pony poppy prairie
prism puffin pumpkin quarry quartz quill rabbit radar raft rainbow raven reef ribbon ridge river robin rocket
saffron sage salmon sandal sapphire satchel scarlet shelter shovel signal silver sketch sleigh slate sparrow spruce
squash summit sunflower swallow sycamore tango teapot thicket thistle thunder tiger timber topaz tulip tundra
turnip twilight umbrella valley velvet violet volcano wagon walnut walrus willow window winter wizard yarrow zephyr
`
  .trim()
  .split(/\s+/);

export const WORDLIST = Array.from(new Set(WORDS));

function randomIndex(max: number): number {
  // Rejection sampling over 32-bit values to avoid modulo bias.
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  let v: number;
  do {
    crypto.getRandomValues(buf);
    v = buf[0];
  } while (v >= limit);
  return v % max;
}

export type PassphraseOptions = { words: number; separator: string; capitalize: boolean; addNumber: boolean };

export function generatePassphrase(opts: PassphraseOptions): { phrase: string; bits: number } {
  const picked = Array.from({ length: opts.words }, () => {
    const w = WORDLIST[randomIndex(WORDLIST.length)];
    return opts.capitalize ? w[0].toUpperCase() + w.slice(1) : w;
  });
  let bits = opts.words * Math.log2(WORDLIST.length);
  if (opts.addNumber) {
    picked.push(String(randomIndex(100)).padStart(2, "0"));
    bits += Math.log2(100);
  }
  return { phrase: picked.join(opts.separator), bits: Math.floor(bits) };
}
