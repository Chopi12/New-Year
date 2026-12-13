import {Snowflakes} from './Snowfall/snowflakes.js'
import {garland} from "./Garland/garland.js";
import { Timer } from './timer/timerForNewYear.js'
import {Game} from './game/game.js'

new Timer()
new Snowflakes()
new Game()

setInterval(() => {
  garland()
}, 600)

