import { Component, type ReactNode } from 'react'
import { View } from 'react-native'
import { TriangleAlert } from 'lucide-react-native'
import { AppButton, EmptyState } from './ui-kit'

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    if (__DEV__) {
      console.error('[ErrorBoundary]', error)
    }
  }

  render() {
    if (this.state.error) {
      return (
        <View className="flex-1 bg-background">
          <EmptyState
            icon={TriangleAlert}
            title="Algo salió mal"
            description="La pantalla se cayó. Probá de nuevo; si sigue pasando, cerrá y volvé a abrir la app."
            action={
              <AppButton onPress={() => this.setState({ error: null })}>
                Reintentar
              </AppButton>
            }
          />
        </View>
      )
    }
    return this.props.children
  }
}
