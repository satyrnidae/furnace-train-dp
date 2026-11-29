const { say } = require('./lib');

// Components of the crossing item, shared by the item modifier and the recipe result
module.exports = {
  crossText: {
    components: JSON.stringify({
      'minecraft:custom_data': { train: { crossing: true } },
      'minecraft:item_name': JSON.parse(say('train.cross.item', 'Rail Crossing')),
      'minecraft:enchantment_glint_override': true
    }),
  },
};
