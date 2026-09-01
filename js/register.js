import { supabase } from './supabase-client.js'

const form = document.getElementById('register-form')
const message = document.getElementById('message')

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const fullName = document.getElementById('full_name').value
  const email = document.getElementById('email').value
  const password = document.getElementById('password').value

  message.textContent = 'Creating account...'

  // Step 1: create the actual login credentials (handled entirely by Supabase auth)
  const { data, error } = await supabase.auth.signUp({
    email,
    password
  })

  if (error) {
    message.textContent = 'Error: ' + error.message
    return
  }

  // Step 2: create the matching profile row, linked by the new user's id.
  // This is the row your RLS policies will later gate with auth.uid() = id.
  const { error: profileError } = await supabase.from('profiles').insert({
    id: data.user.id,
    full_name: fullName,
    verified_status: 'pending'
  })

  if (profileError) {
    message.textContent = 'Account created, but profile setup failed: ' + profileError.message
    return
  }

  // With email confirmation OFF (dev mode), signUp() already returns
  // an active session — so we can go straight to the dashboard.
  // If you turn email confirmation back on later, change this back to
  // redirecting to login.html instead, since there won't be a session yet.
  message.textContent = 'Account created!'
  window.location.href = 'dashboard.html'
})
