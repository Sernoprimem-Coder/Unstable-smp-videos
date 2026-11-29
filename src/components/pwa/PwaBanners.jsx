import { RefreshCw, WifiOff } from 'lucide-react';
import usePwa from '../../hooks/usePwa';
import T from '../common/T';

export default function PwaBanners() {
  const { online, updateReady, applyUpdate } = usePwa();
  return (
    <>
      {!online && <div className="pwa-banner offline" role="status"><WifiOff size={16} aria-hidden="true" />You are offline. Pages you have already opened still work; videos need a connection.</div>}
      {updateReady && (
        <div className="pwa-banner update" role="status">
          <RefreshCw size={16} aria-hidden="true" />A new version of Unstable Archive is ready.
          <button type="button" className="btn btn-sm btn-primary" onClick={applyUpdate}><T>Update now</T></button>
        </div>
      )}
    </>
  );
}
