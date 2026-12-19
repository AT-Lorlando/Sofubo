export default defineAppConfig({
  kaji: {
    id: 'sofubo',
    name: 'Sofubo',
    accent: 120,
    homeTo: '/',
    sections: [
      { to: '/', label: 'Photo', icon: 'lucide:image' },
      { to: '/settings', label: 'Settings', icon: 'lucide:settings' },
    ],
  },
})
