// This folder map currently indexes the frontend only.
const FRONTEND_FOLDERS = {}
const foldersByName = new Map()

function indexFolders(folders) {
	for const [name, contents] of Object.entries(folders) {
		if contents == null || typeof contents != "object" {
			continue
		}

		foldersByName.set(name, contents)
		indexFolders(contents)
	}
}

indexFolders(FRONTEND_FOLDERS)

const folderMap = {
	frontend: FRONTEND_FOLDERS,
	...FRONTEND_FOLDERS,
}

export const Folders = new Proxy(folderMap, {
	get: (folders, name) => {
		if (typeof name != "string") {
			return Reflect.get(folders, name)
		}

		if (Object.hasOwn(folders, name)) {
			return folders[name]
		}

		const folder = foldersByName.get(name)
		if folder == null {
			throw new Error(`Frontend folder or file not found: Folders.${name}`)
		}
		return folder
	},
})
