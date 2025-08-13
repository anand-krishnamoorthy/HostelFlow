import cron from 'node-cron';
import { messagingService } from './messaging';
import { storage } from './storage';

console.log('Setting up scheduled tasks for SMS messaging...');

// Check for scheduled messages every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  try {
    await messagingService.processScheduledMessages();
    console.log('Processed scheduled messages');
  } catch (error) {
    console.error('Error processing scheduled messages:', error);
  }
});

// Send check-in reminders daily at 10 AM
cron.schedule('0 10 * * *', async () => {
  try {
    const bookings = await storage.getActiveBookings();
    
    for (const booking of bookings) {
      const checkInDate = new Date(booking.checkInDate);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      // Send reminder if check-in is tomorrow
      if (checkInDate.toDateString() === tomorrow.toDateString()) {
        await messagingService.sendCheckInReminder(booking.id);
        console.log(`Sent check-in reminder to ${booking.guestName}`);
      }
    }
  } catch (error) {
    console.error('Error sending check-in reminders:', error);
  }
});

// Send payment reminders on the 25th of every month
cron.schedule('0 9 25 * *', async () => {
  try {
    const bookings = await storage.getActiveBookings();
    
    for (const booking of bookings) {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + 1, 5); // 5th of next month
      
      await messagingService.sendPaymentReminder(
        booking.id,
        parseFloat(booking.monthlyRent.toString()),
        dueDate
      );
      console.log(`Sent payment reminder to ${booking.guestName}`);
    }
  } catch (error) {
    console.error('Error sending payment reminders:', error);
  }
});

console.log('✅ SMS messaging scheduler initialized');