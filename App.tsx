import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  AppState,
  blankDay,
  challengeDate,
  challengeDay,
  DayRecord,
  enforceDeadline,
  isComplete,
  todayInTimezone,
  Workout,
} from './src/domain';
import { loadState, saveState } from './src/storage';
import { scheduleFinalHourReminder } from './src/notifications';

const RED = '#D71920';
const logo = require('./assets/mission75-logo.png');
const initial: AppState | null = null;

export default function App() {
  const [state, setState] = useState<AppState | null>(initial);
  const [sessionScreen, setSessionScreen] = useState<'login' | 'briefing' | 'dashboard'>('login');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const previousCompletion = useRef<boolean | null>(null);
  useEffect(() => {
    loadState().then((loaded) => setState(enforceDeadline(loaded)));
  }, []);
  useEffect(() => {
    if (state) saveState(state);
  }, [state]);
  useEffect(() => {
    if (state && !state.notificationId)
      scheduleFinalHourReminder().then((id) => id && setState({ ...state, notificationId: id }));
  }, [state]);
  const today = useMemo(() => state && todayInTimezone(state.activeAttempt.timezone), [state]);
  useEffect(() => {
    if (!state || !today || sessionScreen !== 'dashboard') return;

    const completed = isComplete(state.activeAttempt.days[today] || blankDay(today));
    if (previousCompletion.current === false && completed) {
      Alert.alert(
        'Day complete',
        'All five daily requirements are complete. Report back tomorrow.',
      );
    }
    previousCompletion.current = completed;
  }, [sessionScreen, state, today]);
  if (!state || !today) return <SafeAreaView style={styles.screen} />;
  if (sessionScreen === 'login')
    return (
      <GuestLogin
        onContinue={() => setSessionScreen(state.hasCompletedBriefing ? 'dashboard' : 'briefing')}
      />
    );
  if (sessionScreen === 'briefing')
    return (
      <ChallengeBriefing
        onStart={() => {
          setState({ ...state, hasCompletedBriefing: true });
          setSessionScreen('dashboard');
        }}
      />
    );
  const active = state.activeAttempt;
  const viewingDate = selectedDate || today;
  const record = active.days[viewingDate] || blankDay(viewingDate);
  const dayNo = challengeDay(active, viewingDate);
  const isToday = viewingDate === today;
  const update = (patch: Partial<DayRecord>) => {
    if (!isToday) return;
    setState({
      ...state,
      activeAttempt: { ...active, days: { ...active.days, [today]: { ...record, ...patch } } },
    });
  };
  const savePhoto = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets[0]) update({ photoUri: result.assets[0].uri });
  };
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera permission needed', 'Allow camera access to take a progress photo.');
      return;
    }
    savePhoto(
      await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        cameraType: ImagePicker.CameraType.front,
      }),
    );
  };
  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo library permission needed',
        'Allow photo library access to choose a progress photo.',
      );
      return;
    }
    savePhoto(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 }));
  };
  const removePhoto = () =>
    Alert.alert('Remove daily photo?', 'This will remove the photo from today’s record.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove photo',
        style: 'destructive',
        onPress: () => update({ photoUri: undefined }),
      },
    ]);
  const photo = () =>
    Alert.alert('Daily progress photo', 'Choose how you want to add today’s photo.', [
      { text: 'Take photo', onPress: takePhoto },
      { text: 'Choose from gallery', onPress: choosePhoto },
      ...(record.photoUri
        ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: removePhoto }]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  const toggleWorkout = (outdoors: boolean) => {
    const existing = record.workouts.find((workout) => workout.outdoors === outdoors);
    update({
      workouts: existing
        ? record.workouts.filter((workout) => workout !== existing)
        : [...record.workouts, { minutes: 45, outdoors }],
    });
  };
  const restart = () =>
    Alert.alert('Restart challenge?', 'This permanently removes this attempt on this device.', [
      { text: 'Cancel' },
      {
        text: 'Restart',
        style: 'destructive',
        onPress: () =>
          setState({
            ...state,
            activeAttempt: {
              ...active,
              id: `${Date.now()}`,
              startedOn: today,
              days: { [today]: blankDay(today) },
            },
          }),
      },
    ]);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.kicker}>MISSION75</Text>
            <Pressable
              accessibilityLabel="Open mission calendar"
              onPress={() => setCalendarOpen(true)}
              style={styles.calendarButton}
            >
              <Text style={styles.calendarButtonIcon}>▦</Text>
              <Text style={styles.calendarButtonText}>75</Text>
            </Pressable>
          </View>
          <Text style={styles.day}>DAY {Math.min(Math.max(dayNo, 1), 75)}</Text>
          <Text style={styles.status}>
            {isToday
              ? isComplete(record)
                ? 'DAY COMPLETE. STAND DOWN. REPORT BACK TOMORROW.'
                : 'NO EXCUSES.'
              : 'READ-ONLY DAILY RECORD'}
          </Text>
        </View>
        <CalendarModal
          visible={calendarOpen}
          attempt={active}
          selectedDate={viewingDate}
          today={today}
          onClose={() => setCalendarOpen(false)}
          onSelect={(date) => {
            setSelectedDate(date);
            setCalendarOpen(false);
          }}
        />
        {isComplete(record) && (
          <View style={styles.completion}>
            <Text style={styles.completionTitle}>DAY COMPLETE</Text>
            <Text style={styles.completionText}>
              ALL FIVE REQUIREMENTS ARE DONE. REPORT BACK TOMORROW.
            </Text>
          </View>
        )}
        <View style={styles.account}>
          <Text style={styles.muted}>GUEST MODE · PRIVATE TO THIS DEVICE</Text>
        </View>
        <Text style={styles.section}>{isToday ? "TODAY'S ORDERS" : `DAY ${dayNo} ORDERS`}</Text>
        <Task
          label="Follow your diet"
          checked={record.diet}
          onPress={isToday ? () => update({ diet: !record.diet }) : undefined}
        />
        <Task
          label="Drink one gallon of water"
          checked={record.water}
          onPress={isToday ? () => update({ water: !record.water }) : undefined}
        />
        <Task
          label="Read 10 pages"
          checked={record.reading}
          onPress={isToday ? () => update({ reading: !record.reading }) : undefined}
        />
        <WorkoutTask workouts={record.workouts} onToggle={isToday ? toggleWorkout : undefined} />
        <Pressable
          disabled={!isToday}
          onPress={photo}
          style={[styles.card, record.photoUri && styles.done, !isToday && styles.readOnly]}
        >
          <Text style={styles.task}>{record.photoUri ? '✓  ' : '○  '}Daily progress photo</Text>
          {record.photoUri ? (
            <Image source={{ uri: record.photoUri }} style={styles.photo} />
          ) : (
            <Text style={styles.red}>{isToday ? 'TAP TO ADD PHOTO' : 'NOT RECORDED'}</Text>
          )}
          <Text style={record.photoUri ? styles.red : styles.muted}>
            {record.photoUri
              ? isToday
                ? 'COMPLETE · TAP TO REPLACE'
                : 'COMPLETE'
              : isToday
                ? 'TAKE A PHOTO OR CHOOSE FROM GALLERY'
                : 'READ ONLY'}
          </Text>
        </Pressable>
        {isToday && (
          <Pressable onPress={restart}>
            <Text style={styles.restart}>RESTART CHALLENGE</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function GuestLogin({ onContinue }: { onContinue: () => void }) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.loginContent}>
        <View style={styles.loginHeader}>
          <Image source={logo} style={styles.loginLogo} />
          <Text style={styles.kicker}>MISSION75</Text>
          <Text style={styles.loginTitle}>75 HARD</Text>
          <Text style={styles.status}>BUILD DISCIPLINE, ONE DAY AT A TIME.</Text>
        </View>
        <View style={styles.account}>
          <Text style={styles.task}>Guest mode</Text>
          <Text style={styles.muted}>Your progress stays private on this device.</Text>
          <Button label="CONTINUE AS GUEST" onPress={onContinue} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function ChallengeBriefing({ onStart }: { onStart: () => void }) {
  const rules = [
    'Follow a diet. No alcohol. No cheat meals.',
    'Complete two 45-minute workouts every day. Make one workout outside, whatever the weather.',
    'Drink one gallon (3,8L) of water.',
    'Read 10 pages of a nonfiction book.',
    'Take a progress photo.',
  ];
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.briefingContent}>
        <Text style={styles.kicker}>MISSION BRIEFING</Text>
        <Text style={styles.briefingTitle}>75 HARD{`\n`}CHALLENGE</Text>
        <View style={styles.briefingLine} />
        <Text style={styles.briefingIntro}>
          75 HARD is a 75-day test of discipline. The objective is not a quick transformation—it is
          mental toughness: keeping your word when the work is inconvenient.
        </Text>
        <Text style={styles.section}>THE FIVE ORDERS</Text>
        <View style={styles.rules}>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={styles.ruleCheck}>✓</Text>
              <Text style={styles.ruleText}>{rule}</Text>
            </View>
          ))}
        </View>
        <View style={styles.command}>
          <Text style={styles.commandLabel}>READY TO DEPLOY?</Text>
          <Text style={styles.commandText}>START TODAY. HOLD THE LINE FOR 75 DAYS.</Text>
        </View>
        <Button label="BEGIN THE MISSION" onPress={onStart} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CalendarModal({
  visible,
  attempt,
  selectedDate,
  today,
  onClose,
  onSelect,
}: {
  visible: boolean;
  attempt: AppState['activeAttempt'];
  selectedDate: string;
  today: string;
  onClose: () => void;
  onSelect: (date: string) => void;
}) {
  const days = Array.from({ length: 75 }, (_, index) => index + 1);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.calendar}>
          <View style={styles.calendarHeading}>
            <View>
              <Text style={styles.calendarTitle}>MISSION CALENDAR</Text>
              <Text style={styles.calendarHint}>
                SELECT A DAY TO REVIEW · ONLY TODAY CAN BE EDITED
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>
          </View>
          <View style={styles.calendarGrid}>
            {days.map((number) => {
              const date = challengeDate(attempt, number);
              const completed = isComplete(attempt.days[date] || blankDay(date));
              return (
                <Pressable
                  key={date}
                  onPress={() => onSelect(date)}
                  style={[
                    styles.calendarDay,
                    date === selectedDate && styles.calendarSelected,
                    date === today && styles.calendarToday,
                    completed && styles.calendarComplete,
                  ]}
                >
                  {completed && <View pointerEvents="none" style={styles.completedSlash} />}
                  <Text style={styles.calendarNumber}>{number}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
function Task({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, checked && styles.done, !onPress && styles.readOnly]}
    >
      <Text style={styles.task}>
        {checked ? '✓  ' : '○  '}
        {label}
      </Text>
      <Text style={checked ? styles.red : styles.muted}>{checked ? 'COMPLETE' : 'PENDING'}</Text>
    </Pressable>
  );
}
function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}
function WorkoutTask({
  workouts,
  onToggle,
}: {
  workouts: Workout[];
  onToggle?: (outdoors: boolean) => void;
}) {
  const indoor = workouts.some((workout) => !workout.outdoors);
  const outdoor = workouts.some((workout) => workout.outdoors);
  const complete = indoor && outdoor;
  return (
    <View style={[styles.card, complete && styles.done, !onToggle && styles.readOnly]}>
      <Text style={styles.task}>{complete ? '✓  ' : '○  '}Two 45-minute workouts</Text>
      <View style={styles.subtasks}>
        <Pressable disabled={!onToggle} onPress={() => onToggle?.(false)}>
          <Text style={styles.subtask}>{indoor ? '✓' : '○'} 45 min indoor</Text>
        </Pressable>
        <Pressable disabled={!onToggle} onPress={() => onToggle?.(true)}>
          <Text style={styles.subtask}>{outdoor ? '✓' : '○'} 45 min outdoor</Text>
        </Pressable>
      </View>
      <Text style={complete ? styles.red : styles.muted}>{complete ? 'COMPLETE' : 'PENDING'}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#090909' },
  content: { padding: 20, gap: 10 },
  loginContent: { flex: 1, justifyContent: 'center', padding: 20, gap: 28 },
  briefingContent: { padding: 24, paddingTop: 42, paddingBottom: 36, gap: 20 },
  header: { paddingVertical: 26, borderBottomColor: RED, borderBottomWidth: 2 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calendarButton: {
    width: 40,
    height: 35,
    borderWidth: 1,
    borderColor: RED,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  calendarButtonIcon: { color: '#fff', fontSize: 16 },
  calendarButtonText: { color: RED, fontSize: 11, fontWeight: '900' },
  loginHeader: { gap: 8, alignItems: 'flex-start' },
  loginLogo: { width: 156, height: 156, marginBottom: 8 },
  kicker: { color: RED, fontWeight: '900', letterSpacing: 3 },
  loginTitle: { color: '#fff', fontSize: 42, fontWeight: '900' },
  briefingTitle: {
    color: '#fff',
    fontSize: 38,
    lineHeight: 41,
    fontWeight: '900',
    letterSpacing: 1,
  },
  briefingLine: { height: 2, backgroundColor: RED, width: 72, marginTop: -8 },
  briefingIntro: { color: '#c3c3c3', fontSize: 16, lineHeight: 24 },
  rules: { gap: 14 },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  ruleCheck: { color: RED, fontSize: 20, fontWeight: '900', lineHeight: 22 },
  ruleText: { color: '#fff', fontSize: 15, lineHeight: 22, fontWeight: '600', flex: 1 },
  command: {
    backgroundColor: '#151515',
    borderLeftColor: RED,
    borderLeftWidth: 3,
    padding: 16,
    gap: 5,
    marginTop: 4,
  },
  commandLabel: { color: RED, fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  commandText: { color: '#fff', fontSize: 16, fontWeight: '900', lineHeight: 22 },
  day: { color: '#fff', fontSize: 42, fontWeight: '900' },
  status: { color: '#aaa', letterSpacing: 1 },
  completion: { backgroundColor: RED, padding: 16, gap: 5 },
  completionTitle: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  completionText: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  section: { color: '#888', fontSize: 12, fontWeight: '800', letterSpacing: 2, marginTop: 10 },
  account: {
    backgroundColor: '#101010',
    padding: 14,
    gap: 10,
    borderLeftColor: RED,
    borderLeftWidth: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  calendar: { backgroundColor: '#101010', padding: 18, gap: 12, borderColor: RED, borderWidth: 1 },
  calendarHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  calendarTitle: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  calendarHint: { color: '#888', fontSize: 10, fontWeight: '700', marginTop: 4, maxWidth: 230 },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#555',
  },
  closeButtonText: { color: '#fff', fontSize: 25, lineHeight: 27 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  calendarDay: {
    width: 31,
    height: 31,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1b1b1b',
    borderWidth: 1,
    borderColor: '#303030',
    overflow: 'hidden',
  },
  calendarSelected: { borderColor: '#fff', borderWidth: 2 },
  calendarToday: { borderColor: RED },
  calendarComplete: { backgroundColor: '#5a1114' },
  completedSlash: {
    position: 'absolute',
    width: 45,
    height: 2,
    backgroundColor: RED,
    transform: [{ rotate: '-45deg' }],
  },
  calendarNumber: { color: '#fff', fontSize: 11, fontWeight: '800' },
  card: { backgroundColor: '#151515', borderWidth: 1, borderColor: '#2a2a2a', padding: 16, gap: 8 },
  done: { borderColor: RED },
  readOnly: { opacity: 0.78 },
  task: { color: '#fff', fontSize: 16, fontWeight: '700' },
  muted: { color: '#888' },
  red: { color: RED, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  subtasks: { gap: 6, paddingLeft: 8 },
  subtask: { color: '#ddd', fontSize: 14 },
  button: {
    backgroundColor: RED,
    paddingHorizontal: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  photo: { width: '100%', height: 240, marginTop: 4 },
  restart: {
    color: '#777',
    textAlign: 'center',
    fontWeight: '800',
    marginVertical: 18,
    fontSize: 12,
  },
});
