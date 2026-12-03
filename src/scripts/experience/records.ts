import { experienceData } from '../../utils/data/experienceData';

export const careerStages = [...experienceData].reverse().map(entry => {
    const start = entry.date.split(' – ')[0];
    const [month, year] = start.split(' ');
    return { entry, start, month: month.slice(0, 3), year };
});
