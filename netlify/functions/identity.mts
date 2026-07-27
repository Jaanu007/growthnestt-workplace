import type { UserLoginEvent, UserSignupEvent, UserValidateEvent } from '@netlify/functions'

export default {
  userValidate(event: UserValidateEvent) {
    const email = event.user.email?.toLowerCase()
    const roles = event.user.appMetadata?.roles
    if (email !== 'admin@growthnestt.com' && (!Array.isArray(roles) || roles.length === 0)) return event.deny()
  },
  userSignup(event: UserSignupEvent) {
    const email = event.user.email?.toLowerCase()
    const requestedRoles = event.user.appMetadata?.roles
    const role = email === 'admin@growthnestt.com' ? 'super_admin' : (Array.isArray(requestedRoles) && requestedRoles[0] === 'manager' ? 'manager' : 'employee')
    return { user: { ...event.user, appMetadata: { ...event.user.appMetadata, roles: [role] } } }
  },
  userLogin(event: UserLoginEvent) {
    if (!event.user.email) return event.deny()
  },
}
