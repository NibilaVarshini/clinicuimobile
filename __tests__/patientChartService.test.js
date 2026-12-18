/* eslint-env jest */
import apiClient from '../src/services/apiClient';
import patientChartService, {
  assessmentFromApi,
  chartFromApi,
  parseList,
  sectionPayload,
  toNumber,
} from '../src/services/patientChartService';
import { EMPTY_ASSESSMENT } from '../src/utils/patientAssessment';

jest.mock('../src/services/apiClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
  absoluteUrl: path => `http://api.test${path}`,
  getAuthToken: () => 'token-1',
  postFile: jest.fn(),
}));

const envelope = data => ({ data: { success: true, message: 'OK', data } });

const API_ASSESSMENT = {
  mobile_2: '9876500000',
  occupation: 'Teacher',
  height_cm: 162.5,
  weight_kg: 58,
  complaints: 'Low back pain',
  pain: { site: 'L4-L5', vas: 6 },
  history: { present: 'Two weeks', past: 'None' },
  observation: { build: 'Average', limb_length: 'Equal' },
  palpation: { tenderness: 'Grade 2' },
  testing: { end_feel: 'Firm', limb_length: 'Equal' },
  diagnosis: 'Mechanical LBP',
  problem_list: 'Pain on flexion',
  treatment: {
    goal_type: 'short_term',
    short_term_goal: 'Reduce pain',
    long_term_goal: '',
    plan: 'IFT + exercises',
    days: [
      { day: 3, treatment: 'Core work' },
      { day: 1, treatment: 'IFT' },
    ],
  },
};

beforeEach(() => jest.clearAllMocks());

test('toNumber: blank is null, numeric text is a number, other text is kept for the API to reject', () => {
  expect(toNumber('')).toBeNull();
  expect(toNumber('  ')).toBeNull();
  expect(toNumber(null)).toBeNull();
  expect(toNumber('62.5')).toBe(62.5);
  expect(toNumber(7)).toBe(7);
  expect(toNumber('abc')).toBe('abc');
});

test('maps the API assessment to the app shape, with every value a string', () => {
  const a = assessmentFromApi(API_ASSESSMENT);
  expect(a.contact2).toBe('9876500000');
  expect(a.height).toBe('162.5');
  expect(a.pain.vas).toBe('6');
  expect(a.pain.site).toBe('L4-L5');
  expect(a.observation.limbLength).toBe('Equal');
  expect(a.testing.endFeel).toBe('Firm');
  expect(a.problemList).toBe('Pain on flexion');
  expect(a.treatment).toMatchObject({
    goalType: 'short_term',
    shortTerm: 'Reduce pain',
    selectedDays: ['1', '3'],
    dayNotes: { 1: 'IFT', 3: 'Core work' },
  });
});

test('an empty chart maps to the empty assessment', () => {
  expect(assessmentFromApi(undefined)).toEqual({ ...EMPTY_ASSESSMENT, treatment: { ...EMPTY_ASSESSMENT.treatment, selectedDays: [], dayNotes: {} } });
});

test('each form sends whole sections in API keys', () => {
  const a = assessmentFromApi(API_ASSESSMENT);
  expect(sectionPayload('contact', a)).toEqual({ mobile_2: '9876500000', occupation: 'Teacher', height_cm: 162.5, weight_kg: 58 });
  expect(sectionPayload('contact', { ...a, contact2: ' ', height: '' })).toMatchObject({ mobile_2: null, height_cm: null });

  const complaints = sectionPayload('complaints', a);
  expect(complaints.complaints).toBe('Low back pain');
  expect(complaints.pain).toMatchObject({ site: 'L4-L5', vas: 6, onset: '' });

  const exam = sectionPayload('examination', a);
  expect(exam.observation.limb_length).toBe('Equal');
  expect(exam.observation).not.toHaveProperty('limbLength');
  expect(exam.testing.end_feel).toBe('Firm');

  expect(sectionPayload('diagnosis', a)).toEqual({ diagnosis: 'Mechanical LBP', problem_list: 'Pain on flexion' });
  expect(Object.keys(sectionPayload('history', a))).toEqual(['history']);
  expect(() => sectionPayload('nope', a)).toThrow();
});

test('treatment days round-trip through selectedDays and dayNotes', () => {
  const a = assessmentFromApi(API_ASSESSMENT);
  a.treatment.selectedDays = ['5', '1', '1'];
  a.treatment.dayNotes = { 1: ' IFT ', 5: 'Review' };
  expect(sectionPayload('treatment', a).treatment).toEqual({
    goal_type: 'short_term',
    short_term_goal: 'Reduce pain',
    long_term_goal: '',
    plan: 'IFT + exercises',
    days: [
      { day: 1, treatment: 'IFT' },
      { day: 5, treatment: 'Review' },
    ],
  });
});

test('maps the chart lists', () => {
  const chart = chartFromApi({
    assessment: { data: API_ASSESSMENT, version: 4 },
    reevaluations: [{ reevaluation_id: 2, reevaluation_date: '2026-12-10', pain_score: 0, findings: 'Better' }],
    follow_ups: [{ follow_up_id: 3, follow_up_date: '2026-12-11', findings: 'OK', next_follow_up_date: null }],
    notes: [{ note_id: 9, note_date: '2026-12-12', text: 'Hi', created_by: { user_id: 5, full_name: 'Dr A' } }],
    documents: [
      {
        document_id: 8,
        name: 'X-ray',
        content_type: 'image/jpeg',
        file_url: '/api/v1/patients/1/documents/8/file',
        uploaded_at: '2026-12-12T05:00:00.000Z',
      },
    ],
  });
  expect(chart.version).toBe(4);
  expect(chart.reevaluations[0]).toMatchObject({ id: '2', pain: '0', findings: 'Better' });
  expect(chart.followUps[0]).toMatchObject({ id: '3', nextDate: '' });
  expect(chart.notes[0]).toMatchObject({ id: 'note-9', author: 'Dr A', authorUserId: 5 });
  expect(chart.documents[0]).toMatchObject({ id: '8', isImage: true, uploadedOn: '2026-12-12' });
  expect(patientChartService.documentSource(chart.documents[0])).toEqual({
    uri: 'http://api.test/api/v1/patients/1/documents/8/file',
    headers: { Authorization: 'Bearer token-1' },
  });
});

test('saveSection sends expected_version and returns the saved assessment', async () => {
  apiClient.put.mockResolvedValue(envelope({ data: { ...API_ASSESSMENT, diagnosis: 'Saved' }, version: 5 }));
  const result = await patientChartService.saveSection(12, 'diagnosis', assessmentFromApi(API_ASSESSMENT), 4);
  expect(apiClient.put).toHaveBeenCalledWith('/patients/12/assessment', {
    diagnosis: 'Mechanical LBP',
    problem_list: 'Pain on flexion',
    expected_version: 4,
  });
  expect(result.version).toBe(5);
  expect(result.assessment.diagnosis).toBe('Saved');
});

test('follow-up and medical-info bodies use the API keys', async () => {
  apiClient.post.mockResolvedValue(envelope({ follow_up_id: 1, follow_up_date: '2026-12-17', findings: 'Good' }));
  await patientChartService.addFollowUp(3, { date: '2026-12-17', findings: ' Good ', nextDate: '', remarks: '' });
  expect(apiClient.post).toHaveBeenCalledWith('/patients/3/follow-ups', {
    follow_up_date: '2026-12-17',
    findings: 'Good',
    next_follow_up_date: null,
    remarks: '',
  });

  apiClient.patch.mockResolvedValue(envelope({ patient_id: 3, allergies: ['Penicillin'], medical_history: [] }));
  await patientChartService.updateMedicalInfo(3, { allergies: ['Penicillin'], medicalHistory: [] });
  expect(apiClient.patch).toHaveBeenCalledWith('/patients/3/medical-info', { allergies: ['Penicillin'], medical_history: [] });
});

test('edit and delete calls hit the row endpoints with API keys', async () => {
  apiClient.put.mockResolvedValue(
    envelope({ reevaluation_id: 4, reevaluation_date: '2026-12-10', pain_score: 3, findings: 'Better', plan: '' }),
  );
  const reeval = await patientChartService.updateReevaluation(3, '4', {
    date: '2026-12-10',
    pain: '3',
    findings: ' Better ',
    plan: '',
  });
  expect(apiClient.put).toHaveBeenLastCalledWith('/patients/3/reevaluations/4', {
    reevaluation_date: '2026-12-10',
    findings: 'Better',
    pain_score: 3,
    plan: '',
  });
  expect(reeval).toMatchObject({ id: '4', pain: '3', findings: 'Better' });

  apiClient.put.mockResolvedValue(envelope({ follow_up_id: 2, follow_up_date: '2026-12-12', findings: 'Good' }));
  await patientChartService.updateFollowUp(3, '2', { date: '2026-12-12', findings: 'Good', nextDate: '2026-12-19', remarks: '' });
  expect(apiClient.put).toHaveBeenLastCalledWith('/patients/3/follow-ups/2', {
    follow_up_date: '2026-12-12',
    findings: 'Good',
    next_follow_up_date: '2026-12-19',
    remarks: '',
  });

  // Notes use their server id (noteId), not the screen's "note-9" row id.
  apiClient.put.mockResolvedValue(envelope({ note_id: 9, note_date: '2026-12-17', text: 'Edited' }));
  const note = await patientChartService.updateNote(3, { id: 'note-9', noteId: 9 }, ' Edited ');
  expect(apiClient.put).toHaveBeenLastCalledWith('/patients/3/notes/9', { text: 'Edited' });
  expect(note).toMatchObject({ id: 'note-9', text: 'Edited' });

  apiClient.patch.mockResolvedValue(envelope({ document_id: 5, name: 'MRI report', content_type: 'image/jpeg' }));
  const doc = await patientChartService.renameDocument(3, '5', ' MRI report ');
  expect(apiClient.patch).toHaveBeenLastCalledWith('/patients/3/documents/5', { name: 'MRI report' });
  expect(doc).toMatchObject({ id: '5', name: 'MRI report', isImage: true });

  apiClient.delete.mockResolvedValue(envelope({}));
  await patientChartService.deleteReevaluation(3, '4');
  await patientChartService.deleteFollowUp(3, '2');
  await patientChartService.deleteNote(3, { id: 'note-9', noteId: 9 });
  await patientChartService.deleteDocument(3, '5');
  expect(apiClient.delete.mock.calls.map(call => call[0])).toEqual([
    '/patients/3/reevaluations/4',
    '/patients/3/follow-ups/2',
    '/patients/3/notes/9',
    '/patients/3/documents/5',
  ]);
});

test('parseList splits on lines and commas', () => {
  expect(parseList(' Penicillin \n\nLatex, Dust ')).toEqual(['Penicillin', 'Latex', 'Dust']);
  expect(parseList('')).toEqual([]);
});
