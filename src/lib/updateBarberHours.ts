import { db } from './firebase';
import { doc, updateDoc } from 'firebase/firestore';

export const updateBarberHours = async () => {
  const newWorkingHours = {
    // Francesco (op1)
    op1: {
      tuesday: { start: "12:00", end: "19:30" },
      wednesday: { start: "12:00", end: "19:30" },
      thursday: { start: "12:00", end: "19:30" },
      friday: { start: "12:00", end: "19:30" },
      saturday: { start: "07:00", end: "18:00" },
    },
    // Giuseppe (op2)
    op2: {
      tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    },
    // Walter (op3)
    op3: {
      tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    }
  };

  for (const [barberId, workingHours] of Object.entries(newWorkingHours)) {
    const barberRef = doc(db, 'barbers', barberId);
    await updateDoc(barberRef, {
      workingHours: workingHours
    });
  }
};
