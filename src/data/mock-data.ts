import type { Barber, Service } from '@/types';
import { Scissors, Award, Users, CalendarDays } from 'lucide-react';

export const mockBarbers: Barber[] = [
  {
    id: 'op1',
    name: 'Francesco',
    services: ['serv1', 'serv2', 'serv3'],
    imageUrl: '/francesco.jpeg',
    unavailability: [],
    workingHours: {
      tuesday: { start: "12:00", end: "19:30" },
      wednesday: { start: "12:00", end: "19:30" },
      thursday: { start: "12:00", end: "19:30" },
      friday: { start: "12:00", end: "19:30" },
      saturday: { start: "07:00", end: "18:00" },
    }
  },
  {
    id: 'op2',
    name: 'Giuseppe',
    services: ['serv1', 'serv2'],
    imageUrl: '/giuseppe.jpeg',
    unavailability: [],
    workingHours: {
      tuesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    }
  },
  {
    id: 'op3',
    name: 'Walter',
    services: ['serv1', 'serv3'],
    imageUrl: '/walter.jpeg',
    unavailability: [],
    workingHours: {
      tuesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      wednesday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      thursday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      friday: { start: "07:00", end: "19:00", breakStart: "11:00", breakEnd: "15:30" },
      saturday: { start: "07:00", end: "18:00" },
    }
  },
];

export const mockServices: Service[] = [
  {
    id: 'serv1',
    name: 'Taglio Capelli',
    duration: 30,
    price: 25,
    description: "Taglio capelli."
  },
  {
    id: 'serv2',
    name: 'Modellatura Barba',
    duration: 10,
    price: 15,
    description: "Modellatura barba."
  },
  {
    id: 'serv3',
    name: 'Combo Taglio + Barba',
    duration: 45,
    price: 35,
    description: "Combo taglio + barba."
  },
  {
    id: 'serv4',
    name: 'Trattamento Barba con Panni Caldi',
    duration: 20,
    price: 20,
    description: "Trattamento barba con panni caldi."
  },
];
