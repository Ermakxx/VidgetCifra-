import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  fillMaxHeight,
  fillMaxSize,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import { initialWidgetProps } from './widgetScenarios';
import type { ScheduleWidgetProps } from './widgetViewModel';

/** Home screen widget: left focus card + right column of 3 context cards
 * (SPEC.md 4.1). Everything used by the layout is declared inside the
 * function because the widget runtime serialises only its body.
 */
const ScheduleWidgetView = (
  props: ScheduleWidgetProps,
  environment: { colorScheme?: 'light' | 'dark' },
) => {
  'widget';

  const dark = environment.colorScheme === 'dark';
  const page = dark ? '#121417' : '#F4F6F8';
  const focus = dark ? '#1E2228' : '#FFFFFF';
  const card = dark ? '#262B33' : '#FFFFFF';
  const primary = dark ? '#F2F4F7' : '#151A20';
  const secondary = dark ? '#AEB7C2' : '#5A6672';
  const accent = dark ? '#7FC4FF' : '#1565C0';
  const empty = dark ? '#7A838E' : '#8A949E';

  const statusLabel =
    props.kind === 'lesson'
      ? 'СЕЙЧАС'
      : props.kind === 'break'
        ? 'ПЕРЕМЕНА'
        : 'РАСПИСАНИЕ';

  const cards = [props.cards[0], props.cards[1], props.cards[2]];

  return (
    <Row modifiers={[fillMaxSize(), background(page), paddingAll(8)]}>
      <Column
        modifiers={[
          width(130),
          fillMaxHeight(),
          background(focus),
          padding(10, 8, 10, 8),
        ]}
      >
        <Text
          color={accent}
          style={{ fontSize: 10, fontWeight: 'bold' }}
          maxLines={1}
        >
          {statusLabel}
        </Text>
        <Text
          color={primary}
          style={{ fontSize: 15, fontWeight: 'bold' }}
          maxLines={2}
        >
          {props.statusTitle}
        </Text>
        <Text color={secondary} style={{ fontSize: 10 }} maxLines={1}>
          {props.statusDetail}
        </Text>
        <Text color={accent} style={{ fontSize: 11 }} maxLines={2}>
          {props.countdown}
        </Text>
        <Text color={secondary} style={{ fontSize: 9 }} maxLines={2}>
          {props.nextDaySummary}
        </Text>
      </Column>

      <Spacer modifiers={[width(8)]} />

      <Column modifiers={[width(150), fillMaxHeight()]}>
        {cards.map((item, index) => (
          <Column
            key={index}
            modifiers={[
              background(card),
              padding(6, 5, 6, 5),
              width(150),
            ]}
          >
            <Text
              color={item.subject === '—' ? empty : accent}
              style={{ fontSize: 9, fontWeight: 'bold' }}
              maxLines={1}
            >
              {item.label}
            </Text>
            <Text color={primary} style={{ fontSize: 12 }} maxLines={1}>
              {item.subject}
            </Text>
            <Text color={secondary} style={{ fontSize: 8 }} maxLines={1}>
              {item.detail} {item.timeRange}
            </Text>
          </Column>
        ))}
      </Column>
    </Row>
  );
};

export default createWidget(
  'ScheduleWidget',
  ScheduleWidgetView,
  initialWidgetProps,
);
