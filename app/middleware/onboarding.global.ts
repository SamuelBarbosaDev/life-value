/** Encaminha para a configuração inicial enquanto o perfil não foi configurado. */
export default defineNuxtRouteMiddleware(async (to) => {
  await initApp()
  const { state } = useApp()
  if (!state.value.meta.onboarded && to.path !== '/boas-vindas') return navigateTo('/boas-vindas')
})
