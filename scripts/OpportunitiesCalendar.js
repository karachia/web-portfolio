/**
 * Puts the dates of the dashboard's Opportunities tab in a Google calendar of their own. This is a copy of a script
 * that runs in Google Apps Script. The dashboard shows it with the key filled in, and how to set it up.
 *
 * It only touches the events it made itself, and never the ones in the past.
 */
var KEY = '<key>';
var NAME = 'Opportunities';

function doPost(e) {
	var answer;
	var lock = LockService.getScriptLock();
	try {
		var sent = JSON.parse(e.postData.contents);
		if (KEY.length < 20 || sent.key !== KEY) throw new Error('The key is wrong. Copy the script from the dashboard again.');
		lock.waitLock(30000);
		answer = update(sent.events);
	} catch (error) {
		answer = { error: String(error.message || error) };
	} finally {
		lock.releaseLock();
	}
	return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

function calendar() {
	var saved = PropertiesService.getScriptProperties();
	var id = saved.getProperty('calendar');
	var found = id && CalendarApp.getCalendarById(id);
	if (found) return found;
	found = CalendarApp.createCalendar(NAME, { timeZone: Session.getScriptTimeZone() });
	saved.setProperty('calendar', found.getId());
	return found;
}

/** Each event is { id, date: "2027-01-07", title, text, color, remind, mark }. "mark" changes when anything in it does. */
function update(events) {
	var place = calendar();
	var today = new Date();
	today.setHours(0, 0, 0, 0);
	var end = new Date(today.getFullYear() + 10, 0, 1);
	var old = {};
	var count = { added: 0, changed: 0, removed: 0 };
	place.getEvents(today, end).forEach(function (event) {
		var id = event.getTag('id');
		if (!id || !event.isAllDayEvent() || event.getAllDayStartDate() < today) return;
		if (old[id]) event.deleteEvent();
		else old[id] = event;
	});
	events.forEach(function (wanted) {
		var parts = wanted.date.split('-').map(Number);
		var day = new Date(parts[0], parts[1] - 1, parts[2]);
		var event = old[wanted.id];
		delete old[wanted.id];
		if (event && event.getTag('mark') === wanted.mark) return;
		count[event ? 'changed' : 'added']++;
		if (event) event.setTitle(wanted.title).setDescription(wanted.text).setAllDayDate(day);
		else event = place.createAllDayEvent(wanted.title, day, { description: wanted.text }).setTag('id', wanted.id);
		event.setColor(wanted.color);
		event.removeAllReminders();
		// At 9 in the morning, a week and a day before.
		if (wanted.remind) event.addPopupReminder(7 * 1440 - 540).addPopupReminder(1440 - 540);
		// Last, so an event that was only half done gets finished the next time.
		event.setTag('mark', wanted.mark);
	});
	Object.keys(old).forEach(function (id) {
		old[id].deleteEvent();
		count.removed++;
	});
	return count;
}
