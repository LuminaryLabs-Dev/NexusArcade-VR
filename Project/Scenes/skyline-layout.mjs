// Coordinates and orientation only. Meshes live in skyline-architecture-data.
export const skylineBuildings=[
 {"id":"stepped-office","x":-25,"z":-34,"y":-26},
 {"id":"corner-theater","x":6,"z":-36,"y":-24},
 {"id":"twin-residential","x":24,"z":-48,"y":-29},
 {"id":"broadcast-crown","x":-43,"z":-67,"y":-26,"lot":[-43,-67]},
 {"id":"split-top-offices","x":-60,"z":-45,"y":-25,"lot":[-60,-45]},
 {"id":"lantern-tower","x":51,"z":-22,"y":-24,"lot":[51,-22]},
 {"id":"rounded-corner-block","x":49,"z":-53,"y":-26,"lot":[49,-53]},
 {"id":"narrow-boutique-hotel","x":22,"z":53,"y":-25,"lot":[22,53]},
 {"id":"glass-galleria","x":-19,"z":51,"y":-24,"lot":[-19,51]},
 {"id":"art-deco-apartments","x":-38,"z":35,"y":-24,"lot":[-38,35]},
 {"id":"black-glass-slab","x":-44,"z":-98,"y":-27,"lot":[-44,-98]},
 {"id":"brick-exchange","x":-28,"z":-64,"y":-26,"lot":[-28,-64]},
 {"id":"needle-apartments","x":17,"z":-67,"y":-27,"lot":[17,-67]},
 {"id":"silver-setback","x":35,"z":-68,"y":-26,"lot":[35,-68]},
 {"id":"courtyard-hotel","x":56,"z":-73,"y":-26,"lot":[56,-73]},
 {"id":"offset-stack","x":67,"z":12,"y":-24,"lot":[67,12]},
 {"id":"terraced-residences","x":43,"z":38,"y":-24,"lot":[43,38]},
 {"id":"copper-cap","x":48,"z":59,"y":-24,"angle":3.141592653589793},
 {"id":"attached-twin-blocks","x":70,"z":37,"y":-24,"angle":-2.15},
 {"id":"streetfront-row","x":-3,"z":69,"y":-24,"angle":3.141592653589793},
 {"id":"parkside-flats","x":-53,"z":54,"y":-24,"angle":2.3},
 {"id":"diagonal-glass-tower","x":-54,"z":-24,"y":-24,"angle":0.63,"lot":[-54,-24]},
 {"id":"recessed-office-block","x":-70,"z":5,"y":-24,"angle":1.47,"lot":[-70,5]},
 {"id":"cornice-house","x":-43,"z":-43,"y":-25,"lot":[-43,-43]},
 {"id":"beacon-spire","x":-72,"z":-88,"y":-27}
];
export const cityLots=[
 [-43,-43,12,12,21],[-60,-45,12,9,32],[-43,-67,12,14,39],[-28,-64,9,13,22],
 [17,-67,11,13,25],[35,-68,10,11,21],[49,-53,12,10,31],[56,-73,17,12,33],
 [-54,-24,11,10,22],[51,-22,11,12,24],[-70,5,14,11,23],[67,12,13,12,27],
 [-38,35,10,9,15],[43,38,14,11,21],[-19,51,14,15,24],[22,53,12,11,21],
 [-44,-98,10,12,17],[39,-96,12,11,18]
];
export const avenueX=z=>-10+Math.max(0,-z-22)*.032;
export const roofSkyFar=870;
