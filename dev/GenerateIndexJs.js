import { Files, Paths, Markdown } from "#root/AllImports.js"
import { AbletonParser } from "#root/ableton/AbletonParser.js"

export function GenerateIndexJs() {
	const ableton = AbletonParser.prepareAssets()

	const customWebComponents = Files.at(Paths.frontendFolder)
		.filter(f => f.endsWith(".html") && f.includes("-"))
		.map(f => {
			const content = Files.read(f)
				.replace("\n", "")
				.replace(/\s+/g, " ")
				.trim()

			const name = f.split("/").pop()
				.replace(".html", "")

			let js = Files.findPathOrNull(name + ".js")
			if (js) {
				js = js.replace("frontend/", "#root/")
			}

			return JSON.stringify({
				name: name,
				content: content,
				js: js,
			})
		})

	const htmlContents = Files.at(Paths.frontendFolder) // rename to htmlTemplates
		.filter(f => !f.endsWith("/AGENTS.md"))
		.filter(f => !f.includes("index.html"))
		.filter(f => !f.includes("-"))
		.filter(f => f.endsWith(".html") || f.endsWith(".md"))
		.map(f => {
			let content = Files.read(f)

			if (f.endsWith(".md")) {
				content = Markdown.toHtml(content)
			}

			content = content
				.replace("\n", "")
				.replace(/\s+/g, " ")
				.trim()

			const name = f.split("/").pop()
				.replace(/\.html$/, "")
				.replace(/\.md$/, "")

			return JSON.stringify({ name: name, content: content })
		})


	const asepriteFiles = Files.at(Paths.frontendFolder)
		.filter(f => f.endsWith(".aseprite"))
		.map(f => f.split("/").pop().replace(".aseprite", ""))
		.map(name => `"/generatedAseprite/${name}/${name}"`)

	const audioFiles = Files.at(Paths.frontendFolder)
		.filter(f => f.match(/\.(mp3|wav)$/i))
		.map(f => f.startsWith("frontend/") ? f.substring("frontend/".length) : f)
		.map(f => `"/${f}"`)
		.map(f => f.replace(/\\/g, "/"))
		.concat(ableton.audioPaths.map(path => JSON.stringify(path)))

	const imageFiles = Files.at(Paths.frontendFolder)
		.filter(f => f.match(/\.(png|jpg|jpeg|gif)$/i))
		.map(f => f.startsWith("frontend/") ? f.substring("frontend/".length) : f)
		.map(f => `"/${f}"`)
		.map(f => f.replace(/\\/g, "/"))


	let fileContent = Files.read(Paths.dist.assetPaths)
	fileContent = fileContent.replaceAll("ASEPRITE_FILES", `[${asepriteFiles}]`)
	fileContent = fileContent.replaceAll("HTML_CONTENTS", `[${htmlContents}]`)
	fileContent = fileContent.replaceAll("CUSTOM_WEB_COMPONENTS", `[${customWebComponents}]`)
	fileContent = fileContent.replaceAll("AUDIO_FILES", `[${audioFiles}]`)
	fileContent = fileContent.replaceAll("ABLETON_DATA", JSON.stringify(ableton.data))
	fileContent = fileContent.replaceAll("IMAGE_FILES", `[${imageFiles}]`)

	Files.write(Paths.dist.assetPaths, fileContent)

	const frontendFolders = JSON.stringify(Files.tree(Paths.frontendFolder))
	Files.replace("dist/shared/Folders.js", "const FRONTEND_FOLDERS = {}", `const FRONTEND_FOLDERS = ${frontendFolders}`)
}
