import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || '화면을 불러오는 중 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F3F6FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE5F5] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#EFF4FF] text-[#0B3AA4] flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#0F1D3A] mb-2">일시적인 오류가 발생했습니다</h1>
            <p className="text-sm text-[#4B5E82] mb-6 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B3AA4] text-white text-sm font-semibold hover:bg-[#092D80] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              다시 불러오기
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
