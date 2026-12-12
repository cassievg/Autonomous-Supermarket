const { ACTIVE_PERIOD } = require("../variables/variables");

const secondsToTime = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
        String(hours).padStart(2, '0'),
        String(minutes).padStart(2, '0'),
        String(seconds).padStart(2, '0')
    ].join(':');
};

const createDailyTimestampGenerator = () => {
    const openingTime = (7 * 60 * 60);
    const closingTime = (22 * 60 * 60);

    let currentTime = openingTime;

    return () => {
        if (currentTime > closingTime) {
            throw new Error('Daily operating hours exceeded.');
        }

        const timestamp = secondsToTime(currentTime);

        currentTime += Math.floor(Math.random() * 3) + 1;

        return timestamp;
    };
};

const getArrivalTime = (activePeriod) => {
    const timeWindows = {
        [ACTIVE_PERIOD.MORNINGS]: [7, 11],
        [ACTIVE_PERIOD.MIDDAY]: [11, 15],
        [ACTIVE_PERIOD.MEAL_TIME]: [17, 20],
        [ACTIVE_PERIOD.LATE_NIGHTS]: [20, 22]
    };

    const window = timeWindows[activePeriod];

    const startHour = window ? window[0] : 7;
    const endHour = window ? window[1] : 22;

    const totalMinutes =
        startHour * 60 +
        Math.floor(Math.random() * (endHour - startHour) * 60);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
};

module.exports = {
    createDailyTimestampGenerator,
    getArrivalTime
};