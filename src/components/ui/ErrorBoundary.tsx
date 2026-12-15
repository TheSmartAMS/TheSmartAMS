import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Card, DashboardSkeleton } from '@/components/ui';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details intentionally withheld from UI logs unless handled upstream
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <Card className="p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 text-error-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">Something went wrong</h2>
            <p className="text-sm text-gray-500 dark:text-navy-300 mt-2">
              {this.state.message || 'This view encountered an unexpected error while loading.'}
            </p>
            <div className="flex justify-center gap-2 mt-6">
              <Button variant="outline" onClick={this.handleReset}>Try Again</Button>
              <Button variant="primary" icon={<RefreshCw className="w-4 h-4" />} onClick={() => window.location.reload()}>
                Reload Page
              </Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

export function PageLoader() {
  return (
    <div className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
      <DashboardSkeleton />
    </div>
  );
}
