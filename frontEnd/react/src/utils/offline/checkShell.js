export async function checkShellEntries(urls, { match, repair }) {
    for (const url of urls) {
        if (await match(url)) continue
        if (!repair) return false
        await repair(url)
        if (!await match(url)) return false
    }
    return true
}
