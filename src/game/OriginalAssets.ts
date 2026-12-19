// Checkouts without local GLBs still run.
export const originals = import.meta.glob<string>(
  '../../assets/blender_lab/han_glb/glb/{waterfall,river,beach,sandbox,seesaw,cafe_set,pot_daisy,pot_pink,wood_stairs,pot_violet,pot_marigold,pot_primrose,rock_08,rock_10,flowers_02,flowers_04,flowers_05,flowers_08,fountain,bridge,bench,streetlamp,swing,slide,bus_stop,fence,pine,palm,beach_lounger,flowers_01_natural,flowers_07,flowers_15,foliage_06,foliage_08,foliage_12,foliage_17,rock_03,rock_12,cottage,bakery,town_hall,apple_tree,orange_tree}.glb',
  {query:'?url', import:'default', eager:true},
)
