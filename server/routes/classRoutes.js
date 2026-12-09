const router = require('express').Router();
const controller = require('../controllers/classController');

router.route('/').get(controller.getAll).post(controller.create);
router.route('/:id').get(controller.getById).put(controller.update).delete(controller.remove);

module.exports = router;
