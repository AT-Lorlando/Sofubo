import router from '@adonisjs/core/services/router'

const DisplayController = () => import('#controllers/display_controller')
const AdminController = () => import('#controllers/admin_controller')

router.get('/', [DisplayController, 'index'])
router.get('/photos/:name', [DisplayController, 'photo'])

router.get('/admin', [AdminController, 'index'])
router.post('/admin/photos', [AdminController, 'upload'])
