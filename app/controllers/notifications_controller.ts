import { PushNotifier } from '#services/push_notifier'
import { REMINDER_HOUR } from '#services/reminder'

/** State of the notifications for the Settings page of the app, and a test of the whole path. */
export default class NotificationsController {
  async show() {
    return { missing: new PushNotifier().missing(), reminderAt: `${REMINDER_HOUR}:00` }
  }

  async test() {
    return new PushNotifier().notify({
      kind: 'test',
      title: 'Sofubo',
      text: 'Test notification: the daily reminder will arrive like this one.',
      url: '/settings',
      tag: 'test',
    })
  }
}
