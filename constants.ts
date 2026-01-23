
import { Service, ServiceType } from './types';

export const CURRENCY = "FCFA";
export const DEPOSIT_PERCENTAGE = 0.40;

// Configuration EmailJS via variables d'environnement
export const EMAILJS_CONFIG = {
  SERVICE_ID: process.env.EMAILJS_SERVICE_ID || "",
  TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID || "",
  PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY || ""
};

export const SERVICES: Service[] = [
  {
    id: 'srv_doublage',
    title: ServiceType.DOUBLAGE,
    description: "Enregistrement professionnel pour publicités, films, et documentaires.",
    pricePerHour: 25000,
    minDuration: 1,
    iconName: 'Mic',
    requiresEngineer: true
  },
  {
    id: 'srv_podcast',
    title: ServiceType.PODCAST,
    description: "Studio équipé pour 4 personnes, micros Shure, casques et mixage live.",
    pricePerHour: 15000,
    minDuration: 1,
    iconName: 'Radio',
    requiresEngineer: true
  },
  {
    id: 'srv_postprod',
    title: ServiceType.POST_PROD,
    description: "Mixage, mastering, sound design et nettoyage audio.",
    pricePerHour: 20000,
    minDuration: 2,
    iconName: 'Headphones',
    requiresEngineer: true
  },
  {
    id: 'srv_location',
    title: ServiceType.LOCATION,
    description: "Location du studio sec (sans ingénieur) pour professionnels.",
    pricePerHour: 35000,
    minDuration: 3,
    iconName: 'Music',
    requiresEngineer: false
  },
  {
    id: 'srv_consulting',
    title: ServiceType.CONSULTATION,
    description: "Conseils techniques, direction artistique et audit de projet.",
    pricePerHour: 10000,
    minDuration: 1,
    iconName: 'Users',
    requiresEngineer: false
  }
];
