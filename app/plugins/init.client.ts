/** Carrega o estado salvo e aplica o tema antes da primeira navegação. */
export default defineNuxtPlugin(async () => {
  useTheme().init()
  await initApp()
})
