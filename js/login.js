import { supabase } from './supabase-client.js'

const form = document.getElementById('login-form')
const message = document.getElementById('message')

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const email = document.getElementById('email').value
  const password = document.getElementById('password').value

  message.textContent = 'Logging in...'

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error) {
    message.textContent = 'Error: ' + error.message
    return
  }

  message.textContent = 'Logged in as ' + data.user.email
  window.location.href = 'dashboard.html'
})
