import {
  Box,
  Column,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  height,
  openURL,
  padding,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import { initialWidgetProps } from './widgetScenarios';
import type { ScheduleWidgetProps } from './widgetViewModel';

/** Home screen widget: left focus card + right column of 3 context cards
 * (SPEC.md 4.1).
 *
 * `expo-widgets` serialises this component as source text and re-evaluates it
 * in a separate Hermes runtime that only knows bundle globals, so every design
 * token (palette, radii, sizes) has to live inside the function body.
 *
 * The Glance converter only implements `padding`, `width`, `height`,
 * `fillMax*`, `background`, `cornerRadius` and `clickable` modifiers;
 * flex weights, percentages and arrangements are silently dropped, so the split
 * is expressed with concrete dp sizes for the default 374 x 210 dp widget
 * (inner 354 x 190 dp): 205 + 8 + 141 = 354 dp, i.e. 58 % / 42 %.
 *
 * `src/widgets/widgetLayout.test.ts` guards the contract.
 */
const ScheduleWidgetView = (
  props: ScheduleWidgetProps,
  environment: { colorScheme?: 'light' | 'dark' },
) => {
  'widget';

  const scheduleUrl = 'https://j.zifra42.ru/dist/';

  const dark = environment?.colorScheme === 'dark';
  const isLesson = props.kind === 'lesson';
  const isBreak = props.kind === 'break';

  const radius = 22;
  const cardRadius = 14;
  const gap = 8;
  const pagePadding = 10;

  // Left focus card 205 + gap 8 + right column 141 = 354 dp of inner width.
  const focusWidth = 205;
  const columnWidth = 141;
  // Three equal cards: (190 - 2 * 8) / 3 = 58 dp.
  const cardHeight = 58;
  // Inner focus card width: 205 - 2 * 14 = 177 dp.
  const progressWidth = 177;
  const progressHeight = 8;
  const progressRadius = 4;

  const page = dark ? '#181A20' : '#F4F6FA';
  const surface = dark ? '#21252E' : '#FFFFFF';
  const surfacePast = dark ? '#1B1F26' : '#ECEFF5';
  const surfaceCurrent = isLesson
    ? dark
      ? '#252B3D'
      : '#EEF0FE'
    : isBreak
      ? dark
        ? '#332B1E'
        : '#FDF3E4'
      : dark
        ? '#262B33'
        : '#EEF1F6';

  const textPrimary = dark ? '#F3F5F9' : '#141821';
  const textSecondary = dark ? '#A9B2C0' : '#5C6573';
  const textMuted = dark ? '#6F7783' : '#9AA3AF';

  const accent = isLesson
    ? dark
      ? '#A9B4FF'
      : '#3B49B4'
    : isBreak
      ? dark
        ? '#FFC46B'
        : '#A35F00'
      : dark
        ? '#C3CAD6'
        : '#3E4A5F';

  const chipBg = isLesson
    ? dark
      ? '#2A2F49'
      : '#E7EAFF'
    : isBreak
      ? dark
        ? '#3A2F1D'
        : '#FDEFD8'
      : dark
        ? '#2B303A'
        : '#ECEFF4';

  const chipText = isLesson
    ? dark
      ? '#C3CBFF'
      : '#3B49B4'
    : isBreak
      ? dark
        ? '#FFD9A0'
        : '#8A5000'
      : dark
        ? '#C3CAD6'
        : '#3E4A5F';

  const badgeBg = dark ? '#2A2F38' : '#E3E8F1';
  const badgeText = dark ? '#C4CCD8' : '#4E5A6B';
  const progressTrack = dark ? '#343B48' : '#E3E7EE';

  const statusLabel = isLesson
    ? 'СЕЙЧАС'
    : isBreak
      ? 'ПЕРЕМЕНА'
      : 'РАСПИСАНИЕ';

  const isActive = isLesson || isBreak;
  const progress = Math.min(1, Math.max(0, props.progress || 0));
  const nextDayLine = props.nextDaySummary
    ? `Далее: ${props.nextDaySummary}`
    : '';

  const cards = [props.cards[0], props.cards[1], props.cards[2]];

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background(page),
        cornerRadius(radius),
        padding(pagePadding, pagePadding, pagePadding, pagePadding),
        openURL(scheduleUrl),
      ]}
    >
      <Row modifiers={[fillMaxSize()]}>
        <Box
          modifiers={[
            width(focusWidth),
            fillMaxHeight(),
            background(surface),
            cornerRadius(cardRadius),
            padding(14, 12, 14, 12),
          ]}
          contentAlignment="topStart"
        >
          <Column>
            <Box
              modifiers={[
                background(chipBg),
                cornerRadius(7),
                padding(8, 3, 8, 3),
              ]}
            >
              <Text
                color={chipText}
                style={{ fontSize: 9, fontWeight: 'bold' }}
                maxLines={1}
              >
                {statusLabel}
              </Text>
            </Box>

            <Spacer modifiers={[height(8)]} />

            <Text
              color={textPrimary}
              style={{ fontSize: 17, fontWeight: 'bold' }}
              maxLines={2}
            >
              {props.statusTitle}
            </Text>

            {props.statusDetail ? (
              <>
                <Spacer modifiers={[height(3)]} />
                <Text
                  color={textSecondary}
                  style={{ fontSize: 11, fontWeight: '500' }}
                  maxLines={1}
                >
                  {props.statusDetail}
                </Text>
              </>
            ) : null}

            {isActive ? (
              <>
                <Spacer modifiers={[height(12)]} />
                <LinearProgressIndicator
                  progress={progress}
                  color={accent}
                  trackColor={progressTrack}
                  modifiers={[
                    width(progressWidth),
                    height(progressHeight),
                    cornerRadius(progressRadius),
                  ]}
                />

                <Spacer modifiers={[height(12)]} />

                <Text
                  color={accent}
                  style={{ fontSize: 17, fontWeight: 'bold' }}
                  maxLines={2}
                >
                  {props.countdown}
                </Text>

                {props.roomLine ? (
                  <Text
                    color={textPrimary}
                    style={{ fontSize: 15, fontWeight: 'bold' }}
                    maxLines={1}
                    modifiers={[padding(0, 3, 0, 0)]}
                  >
                    {props.roomLine}
                  </Text>
                ) : null}
              </>
            ) : null}
          </Column>

          <Box modifiers={[fillMaxSize()]} contentAlignment="bottomStart">
            <Column>
              {!isActive && nextDayLine ? (
                <Text color={textMuted} style={{ fontSize: 11 }} maxLines={3}>
                  {nextDayLine}
                </Text>
              ) : null}
            </Column>
          </Box>
        </Box>

        <Spacer modifiers={[width(gap)]} />

        <Column modifiers={[width(columnWidth), fillMaxHeight()]}>
          {cards.map((item, index) => {
            const cardColor =
              item.tone === 'past'
                ? surfacePast
                : item.tone === 'current'
                  ? surfaceCurrent
                  : surface;

            return (
              <Column
                key={index}
                modifiers={[
                  height(cardHeight + gap),
                  padding(0, 0, 0, index === cards.length - 1 ? 0 : gap),
                ]}
              >
                <Column
                  modifiers={[
                    fillMaxSize(),
                    background(cardColor),
                    cornerRadius(cardRadius),
                    padding(9, 6, 9, 6),
                  ]}
                >
                  <Row>
                    <Text
                      color={item.tone === 'current' ? accent : textMuted}
                      style={{ fontSize: 8, fontWeight: 'bold' }}
                      maxLines={1}
                    >
                      {item.label}
                    </Text>

                    {item.room ? (
                      <>
                        <Spacer modifiers={[width(5)]} />
                        <Box
                          modifiers={[
                            background(badgeBg),
                            cornerRadius(5),
                            padding(5, 1, 5, 1),
                          ]}
                        >
                          <Text
                            color={badgeText}
                            style={{ fontSize: 8, fontWeight: 'bold' }}
                            maxLines={1}
                          >
                            {item.room}
                          </Text>
                        </Box>
                      </>
                    ) : null}
                  </Row>

                  <Spacer modifiers={[height(3)]} />

                  <Text
                    color={
                      item.tone === 'past' ? textSecondary : textPrimary
                    }
                    style={{ fontSize: 13, fontWeight: 'bold' }}
                    maxLines={1}
                  >
                    {item.subject}
                  </Text>

                  <Spacer modifiers={[height(2)]} />

                  <Text color={textSecondary} style={{ fontSize: 9 }} maxLines={1}>
                    {item.detail
                      ? `${item.timeRange} · ${item.detail}`
                      : item.timeRange}
                  </Text>
                </Column>
              </Column>
            );
          })}
        </Column>
      </Row>
    </Box>
  );
};

export default createWidget(
  'ScheduleWidget',
  ScheduleWidgetView,
  initialWidgetProps,
);
