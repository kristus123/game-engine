import { GenerateImports } from "#root/dev/GenerateImports.js"

GenerateImports()


const { GenerateBackend } = await import("#root/AllImports.js") // needs to be placed after GenerateImports()
GenerateBackend(process.argv[2]) // pass environment - "DEVELOPMENT" or "PRODUCTION"

// Needs to be imported like this because the transpiled folder is non existent before and it does not like that.
const { StartServer } = await import("#root/transpiledBackend/StartServer.js")

StartServer("PROD")
