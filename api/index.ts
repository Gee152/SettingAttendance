import "reflect-metadata"
import { CmdRest } from "../src/delivery/cmd/cmd"

const app = new CmdRest().getApp()

export default app
module.exports = app
