import { Component, ErrorInfo, ReactNode } from 'react';
import { LuluMascot } from './Scenery';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Terjadi kendala pada tampilan.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#fbf7ec] dark:bg-[#1c2838] text-[#2e4466] dark:text-[#eef2f7]">
          <div className="max-w-md w-full rounded-3xl p-8 text-center surface-card space-y-4">
            <div className="flex justify-center">
              <LuluMascot size={72} />
            </div>
            <h1 className="font-display text-2xl font-bold">Ada sedikit kendala</h1>
            <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
              Maaf ya, halaman ini perlu dimuat ulang agar kembali nyaman digunakan.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold transition-colors"
            >
              Muat ulang halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
