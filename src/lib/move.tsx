import { useContext } from 'react';
import { useReducedMotion as asked } from 'react-native-reanimated';
import { Calm } from './calm';

/** Everything that moves by itself. The phone apps use Reanimated. The web version has a small stand-in of its own. */
export { default, cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
/** The reader asked the phone for less motion, or the page is about something sad. */
export const useReducedMotion = (): boolean => { const less = asked(), calm = useContext(Calm); return less || calm; };
