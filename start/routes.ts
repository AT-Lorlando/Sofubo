import router from '@adonisjs/core/services/router'

const DisplayController = () => import('#controllers/display_controller')
const AdminController = () => import('#controllers/admin_controller')
const ApiController = () => import('#controllers/api_controller')
const NotificationsController = () => import('#controllers/notifications_controller')

router.get('/', [DisplayController, 'index'])
router.get('/photos/:name', [DisplayController, 'photo'])

router.get('/admin', [AdminController, 'index'])
router.post('/admin/photos', [AdminController, 'upload'])
router.post('/admin/photos/:name/delete', [AdminController, 'destroy'])

router.get('/api/photo', [ApiController, 'latest'])
router.post('/api/photos', [ApiController, 'upload'])
router.get('/api/notifications', [NotificationsController, 'show'])
router.post('/api/notifications/test', [NotificationsController, 'test'])
