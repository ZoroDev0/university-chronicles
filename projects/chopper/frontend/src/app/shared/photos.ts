/**
 * Medical photography from Unsplash (free Unsplash License), hot-linked from the Unsplash CDN as their
 * guidelines recommend. Every photo is credited in the landing-page footer.
 */
export interface Photo {
  id: string;
  raw: string;
  user: string;
  link: string;
  alt: string;
}

export function img(p: Photo, w: number, h?: number): string {
  return `${p.raw}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=70`;
}

const P = (id: string, raw: string, user: string, link: string, alt: string): Photo => ({ id, raw, user, link, alt });

export const PHOTOS = {
  clinician: P('clinician', 'https://images.unsplash.com/photo-1623854767648-e7bb8009f0db', 'Siednji Leon', 'https://unsplash.com/photos/smiling-woman-in-white-long-sleeve-shirt-with-stethoscope-on-her-neck-lnlSIsiSjjc', 'smiling woman in white long sleeve shirt with stethoscope on her neck'),
  consultation: P('consultation', 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133', 'National Cancer Institute', 'https://unsplash.com/photos/doctor-talking-to-patient-in-clinic-tl447mekwuQ', 'A smiling doctor in a white coat talking to a patient in a clinic'),
  microscope: P('microscope', 'https://images.unsplash.com/photo-1639772823907-a716be4bdecc', 'Akram Huseyn', 'https://unsplash.com/photos/a-gloved-hand-operating-a-microscope-in-a-laboratory-Qv8JEwWUhSI', 'a gloved hand operating a microscope in a laboratory'),
  testTube: P('testTube', 'https://images.unsplash.com/photo-1631557675464-77cf8f0d9426', 'National Cancer Institute', 'https://unsplash.com/photos/a-person-in-white-gloves-is-holding-a-test-tube-fFGaNob1Cx4', 'a person in white gloves is holding a test tube'),
  bloodPressure: P('bloodPressure', 'https://images.unsplash.com/photo-1631815587646-b85a1bb027e1', 'CDC', 'https://unsplash.com/photos/a-doctor-checking-the-blood-pressure-of-a-patient-XdErxxR6Xog', 'a doctor checking the blood pressure of a patient'),
  glucoseMeter: P('glucoseMeter', 'https://images.unsplash.com/photo-1684156486280-ff59f07fc5bb', 'Sweet Life', 'https://unsplash.com/photos/a-person-blood-sugar-testing-using-a-gluco-meter-O9Ygl6vmWhk', 'a person blood sugar testing using a gluco-meter'),
  scientist: P('scientist', 'https://images.unsplash.com/photo-1766297246931-7b861269dab0', 'Chidera Faustina Okeke', 'https://unsplash.com/photos/scientist-looking-through-a-microscope-in-a-lab-mO1eipp0ah8', 'Scientist looking through a microscope in a lab'),
  stethoscope: P('stethoscope', 'https://images.unsplash.com/photo-1763070282954-c6f7c27d6ffa', 'anita shirmohamadi', 'https://unsplash.com/photos/a-close-up-of-a-burgundy-stethoscope-on-a-white-surface-op83x8YCXPc', 'A close-up of a burgundy stethoscope on a white surface'),
  insulinPens: P('insulinPens', 'https://images.unsplash.com/photo-1682330709591-aa4b18ac1030', 'Sweet Life', 'https://unsplash.com/photos/a-couple-of-insulin-pens-sitting-on-top-of-a-wooden-table-kKE_MOPdjCw', 'a couple of insulin pens sitting on top of a wooden table'),
  nurseScrubs: P('nurseScrubs', 'https://images.unsplash.com/photo-1622253692010-333f2da6031d', 'Bruno Rodrigues', 'https://unsplash.com/photos/man-in-blue-medical-scrubs-279xIHymPYY', 'A smiling man in blue medical scrubs with a stethoscope around his neck'),
  flashMonitor: P('flashMonitor', 'https://images.unsplash.com/photo-1683712805918-f59de024974c', 'Sweet Life', 'https://unsplash.com/photos/a-person-scanning-blood-glucose-with-a-flash-glucose-monitor-x0dK2Tj7oDA', 'a person scanning blood glucose with a flash glucose monitor'),
  bpGauge: P('bpGauge', 'https://images.unsplash.com/photo-1700832082200-af7deeb63d9b', 'Immo Wegmann', 'https://unsplash.com/photos/stethoscope-and-blood-pressure-gauge-njrDE70M2VI', 'A black stethoscope and a blood pressure gauge on a white fabric surface'),
  doctorCoat: P('doctorCoat', 'https://images.unsplash.com/photo-1678695972687-033fa0bdbac9', 'Ato Aikins', 'https://unsplash.com/photos/a-woman-wearing-a-white-coat-and-a-stethoscope-TPT4pevJEmQ', 'a woman wearing a white coat and a stethoscope'),
  bloodSample: P('bloodSample', 'https://images.unsplash.com/photo-1760074032551-fef8992ca72d', 'Amari Shutters', 'https://unsplash.com/photos/two-scientists-examining-a-blood-sample-in-a-test-tube-Vw2O5QkDJQo', 'Two scientists examining a blood sample in a test tube'),
  insulinShot: P('insulinShot', 'https://images.unsplash.com/photo-1683027415954-05df9cf29a43', 'Sweet Life', 'https://unsplash.com/photos/a-person-holding-an-insulin-injection-r2PaWqX2Chk', 'a person holding an insulin injection'),
  chart: P('chart', 'https://images.unsplash.com/photo-1758691461990-03b49d969495', 'Vitaly Gariev', 'https://unsplash.com/photos/doctor-writing-on-a-patients-chart-8WYkI3cEZm8', "Doctor writing on a patient's chart"),
  petriDish: P('petriDish', 'https://images.unsplash.com/photo-1581091007718-0c50d599bfd0', 'ThisisEngineering', 'https://unsplash.com/photos/microscope-with-petri-dish-in-laboratory-bcqDxjddPGk', 'A person in blue gloves placing a petri dish under a laboratory microscope'),
  prescription: P('prescription', 'https://images.unsplash.com/photo-1562243061-204550d8a2c9', 'Alexander Grey', 'https://unsplash.com/photos/shallow-focus-photography-of-prescription-bottle-with-capsules-FEPfs43yiPE', 'shallow focus photography of prescription bottle with capsules'),
  fingerPrick: P('fingerPrick', 'https://images.unsplash.com/photo-1683727420520-5c0cef1ada3a', 'Sweet Life', 'https://unsplash.com/photos/finger-prick-testing-for-blood-glucose-using-a-needle-JcOs8kVVte0', 'Finger prick testing for blood glucose using a needle'),
  bedside: P('bedside', 'https://images.unsplash.com/photo-1581056771107-24ca5f033842', 'National Cancer Institute', 'https://unsplash.com/photos/doctor-talking-to-hospital-patient-DK--4VWK1tw', 'A doctor in a white coat talking to a patient in a hospital bed'),
  clinicCheck: P('clinicCheck', 'https://images.unsplash.com/photo-1631815590058-860e4f83c1e8', 'CDC', 'https://unsplash.com/photos/healthcare-worker-checking-blood-pressure-Y2lUjUiay-o', "A healthcare worker in blue scrubs checking a woman's blood pressure in a clinic"),
  physician: P('physician', 'https://images.unsplash.com/photo-1637059824899-a441006a6875', 'vaibhav vivian', 'https://unsplash.com/photos/a-man-with-a-stethoscope-standing-with-his-arms-crossed-3HIroMoyre8', 'a man with a stethoscope standing with his arms crossed'),
  stethHold: P('stethHold', 'https://images.unsplash.com/photo-1638202993928-7267aad84c31', 'Alexandr Podvalny', 'https://unsplash.com/photos/a-woman-in-a-white-shirt-holding-a-stethoscope-tE7_jvK-_YU', 'a woman in a white shirt holding a stethoscope'),
};

export const ALL_PHOTOS: Photo[] = Object.values(PHOTOS);
