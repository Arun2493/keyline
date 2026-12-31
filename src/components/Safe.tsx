import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { refresh } from '../lib/edition';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Button, Txt } from './ui';

type Props = { children: React.ReactNode; what: 'app' | 'page' | 'story' | 'extra'; link?: string };

/** When one part breaks, only that part stops. The rest of the app goes on, and nothing is sent anywhere. */
export class Safe extends React.Component<Props, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  again = () => {
    // Back to a clean start. Saved stories, marks and settings stay.
    if (this.props.what === 'app') {
      useStore.getState().set({ tab: 'today', visit: undefined, unread: false, jump: undefined, reel: undefined, explain: undefined, edition: undefined, fresh: [], checkedAt: 0 });
      void refresh(true);
    }
    this.setState({ broken: false });
  };
  render() {
    if (!this.state.broken) return this.props.children;
    const { what, link } = this.props;
    return what === 'extra' ? null : what === 'app' ? <Whole onPress={this.again} /> : <Part story={what === 'story'} link={link} onPress={this.again} />;
  }
}

function Part({ story, link, onPress }: { story: boolean; link?: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: c.bg }}>
      <Txt size={24} lh={30} font="extra" tight>{story ? 'This story cannot be shown here' : 'This page is not working right now'}</Txt>
      <Txt size={17} lh={25} color={c.soft}>{story ? 'Swipe up for the next one, or read it at the news site.' : 'Everything you saved is still here. The other pages still work.'}</Txt>
      <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
        {story && link ? <Button href={link}>Read it at the news site</Button> : <Button onPress={onPress}>Try again</Button>}
      </View>
    </View>
  );
}

/** Drawn without the app's own parts, because one of those may be what broke. */
function Whole({ onPress }: { onPress: () => void }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 14, backgroundColor: '#FFFFFF' }}>
      <Text accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32, fontWeight: '800', color: '#000000' }}>Something went wrong</Text>
      <Text style={{ fontSize: 17, lineHeight: 25, color: '#444444' }}>What you saved is still here. Start again to get the news.</Text>
      <Pressable accessibilityRole="button" onPress={onPress} style={{ alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', borderRadius: 24, paddingHorizontal: 22, backgroundColor: '#000000' }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF' }}>Start again</Text>
      </Pressable>
    </View>
  );
}
