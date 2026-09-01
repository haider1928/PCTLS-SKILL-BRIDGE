import { supabase } from './supabase-client.js'
import { requireLogin } from './auth-guard.js'

// Redirects to login.html if not logged in. Everything below only
// runs if a valid session exists.
const session = await requireLogin()
const userId = session.user.id

const welcomeMessage = document.getElementById('welcome-message')
welcomeMessage.textContent = 'Signed in as ' + session.user.email

// ---------- Sidebar navigation ----------
const navItems = document.querySelectorAll('.nav-item')
const sections = document.querySelectorAll('.dashboard-section')

navItems.forEach((item) => {
  item.addEventListener('click', () => {
    // Update active tab styling
    navItems.forEach((i) => i.classList.remove('active'))
    item.classList.add('active')

    // Show only the matching section
    const target = item.dataset.section
    sections.forEach((section) => {
      section.hidden = section.id !== 'section-' + target
    })
  })
})

// ---------- Logout ----------
document.getElementById('logout-btn').addEventListener('click', async () => {
  await supabase.auth.signOut()
  window.location.href = 'login.html'
})

// ---------- Profile: load existing data ----------
const profileForm = document.getElementById('profile-form')
const profileMessage = document.getElementById('profile-message')
const verifiedBadge = document.getElementById('verified-badge')

async function loadProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, campus, bio, availability_status, verified_status')
    .eq('id', userId)
    .single()

  if (error) {
    profileMessage.textContent = 'Could not load profile: ' + error.message
    return
  }

  document.getElementById('full_name').value = data.full_name || ''
  document.getElementById('campus').value = data.campus || ''
  document.getElementById('bio').value = data.bio || ''
  document.getElementById('availability_status').value = data.availability_status || 'not available'
  verifiedBadge.textContent = data.verified_status || 'pending'
}

// ---------- Profile: save changes ----------
profileForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  profileMessage.textContent = 'Saving...'

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: document.getElementById('full_name').value,
      campus: document.getElementById('campus').value,
      bio: document.getElementById('bio').value,
      availability_status: document.getElementById('availability_status').value
    })
    .eq('id', userId) // matches your RLS UPDATE policy: auth.uid() = id

  if (error) {
    profileMessage.textContent = 'Error: ' + error.message
    return
  }

  profileMessage.textContent = 'Profile saved.'
})

loadProfile()
