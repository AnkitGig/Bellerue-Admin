import { create } from 'zustand';
import { DOCUMENT_TYPES, PLATFORM_FEE_RATE } from '../constants/app.constants';
export const useUi = create(() => ({ feeRate: PLATFORM_FEE_RATE as number, documentTypes: DOCUMENT_TYPES, showBadge: true }));
