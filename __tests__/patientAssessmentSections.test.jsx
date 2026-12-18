/**
 * PatientAssessmentSections: shows the chart's complaints, history, examination
 * (incl. palpation) and diagnosis, and saves one form with the chart version.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import PatientAssessmentSections from '../src/components/PatientAssessmentSections';
import patientChartService from '../src/services/patientChartService';
import { EMPTY_ASSESSMENT } from '../src/utils/patientAssessment';

jest.mock('@react-navigation/native', () => {
  const { useEffect } = require('react');
  return { useFocusEffect: cb => useEffect(cb, [cb]) };
});

const mockToast = { success: jest.fn(), error: jest.fn() };
jest.mock('../src/hooks/useToast', () => () => mockToast);

jest.mock('../src/services/patientChartService', () => ({
  __esModule: true,
  default: { getChart: jest.fn(), saveSection: jest.fn() },
}));

const chart = {
  version: 3,
  assessment: {
    ...EMPTY_ASSESSMENT,
    complaints: 'Knee pain',
    diagnosis: 'Patellofemoral pain',
    palpation: { ...EMPTY_ASSESSMENT.palpation, tenderness: 'Medial joint line' },
  },
};

const texts = root => root.findAllByType(Text).map(t => [].concat(t.props.children).join(''));
const flush = () => act(async () => {});

async function renderSections(props) {
  let tree;
  await act(async () => {
    tree = ReactTestRenderer.create(<PatientAssessmentSections patientId="8" {...props} />);
  });
  await flush();
  return tree;
}

beforeEach(() => {
  jest.clearAllMocks();
  patientChartService.getChart.mockResolvedValue(chart);
});

test('shows the chart sections, including palpation, read-only without canEdit', async () => {
  const tree = await renderSections();
  const shown = texts(tree.root);

  expect(patientChartService.getChart).toHaveBeenCalledWith('8');
  ['Complaints', 'History', 'Examination', 'Palpation', 'Diagnosis', 'Knee pain', 'Medial joint line'].forEach(t =>
    expect(shown).toContain(t),
  );
  expect(tree.root.findAll(n => typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('Edit '))).toHaveLength(0);
});

test('edit examination saves the section with the chart version', async () => {
  patientChartService.saveSection.mockResolvedValue({ assessment: chart.assessment, version: 4 });
  const tree = await renderSections({ canEdit: true });

  const editExamination = tree.root.findAll(
    n => n.props.accessibilityLabel === 'Edit Examination' && typeof n.props.onPress === 'function',
  )[0];
  await act(async () => editExamination.props.onPress());
  await act(async () => tree.root.findByProps({ testID: 'assessment-save' }).props.onPress());

  expect(patientChartService.saveSection).toHaveBeenCalledWith(
    '8',
    'examination',
    expect.objectContaining({ palpation: expect.objectContaining({ tenderness: 'Medial joint line' }) }),
    3,
  );
  expect(mockToast.success).toHaveBeenCalled();
});
