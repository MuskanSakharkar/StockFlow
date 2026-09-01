import React from 'react';
import { UnifiedScannerModal, UnifiedScannerModalProps } from './UnifiedScannerModal';

export const BarcodeScannerModal: React.FC<UnifiedScannerModalProps> = (props) => {
  return <UnifiedScannerModal {...props} />;
};

export { UnifiedScannerModal };
export default BarcodeScannerModal;
