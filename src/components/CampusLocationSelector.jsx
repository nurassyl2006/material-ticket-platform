import React, { useState, useEffect, useMemo } from 'react';
import {
  CAMPUS_BLOCKS,
  CAMPUS_FLOORS,
  CAMPUS_ROOMS,
  recognizeRoom,
  getRoomsByBlockAndFloor
} from '../campusRooms';

const BLOCKS_LIST = ['blockA', 'blockB', 'blockC', 'blockD'];
const FLOORS_LIST = ['basement', 'floor1', 'floor2', 'floor3'];

export const CampusLocationSelector = ({
  value = '',
  onChange,
  department = 'engineering',
  t
}) => {
  const [block, setBlock] = useState('blockA');
  const [floor, setFloor] = useState('floor1');
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  const [isCustomRoom, setIsCustomRoom] = useState(false);
  const [customRoomText, setCustomRoomText] = useState('');

  // Sync local selectors when value is set/updated externally (e.g. from subcategory preset)
  useEffect(() => {
    if (!value || typeof value !== 'string') return;
    const recognized = recognizeRoom(value);
    if (recognized) {
      setBlock(recognized.blockKey);
      setFloor(recognized.floorKey);
      setSelectedRoomCode(recognized.code);
      setIsCustomRoom(false);
    }
  }, [value]);

  const currentFloorRooms = useMemo(() => {
    const floorNum = floor === 'basement' ? 0 : parseInt(floor.replace(/\D/g, ''), 10) || 1;
    return getRoomsByBlockAndFloor(block, floorNum);
  }, [block, floor]);

  const formatLocation = (bKey, fKey, roomCode, customText = '') => {
    const blockMeta = CAMPUS_BLOCKS[bKey] || { name: bKey };
    const floorMeta = CAMPUS_FLOORS[fKey] || { label: fKey };
    const parts = [blockMeta.name, floorMeta.label];

    if (roomCode === '__custom__') {
      if (customText.trim()) parts.push(customText.trim());
    } else if (roomCode) {
      const matched = CAMPUS_ROOMS.find(r => r.code === roomCode);
      if (matched) {
        parts.push(matched.name ? `${matched.code} (${matched.name})` : matched.code);
      } else {
        parts.push(roomCode);
      }
    }

    return parts.join(' • ');
  };

  const handleBlockSelect = (newBlockKey) => {
    const floorNum = floor === 'basement' ? 0 : parseInt(floor.replace(/\D/g, ''), 10) || 1;
    const roomsOnFloor = getRoomsByBlockAndFloor(newBlockKey, floorNum);
    const nextRoomCode = roomsOnFloor[0]?.code || '';

    setBlock(newBlockKey);
    setIsCustomRoom(false);
    setCustomRoomText('');
    setSelectedRoomCode(nextRoomCode);

    if (onChange) {
      onChange(formatLocation(newBlockKey, floor, nextRoomCode));
    }
  };

  const handleFloorSelect = (newFloorKey) => {
    const floorNum = newFloorKey === 'basement' ? 0 : parseInt(newFloorKey.replace(/\D/g, ''), 10) || 1;
    const roomsOnFloor = getRoomsByBlockAndFloor(block, floorNum);
    const nextRoomCode = roomsOnFloor[0]?.code || '';

    setFloor(newFloorKey);
    setIsCustomRoom(false);
    setCustomRoomText('');
    setSelectedRoomCode(nextRoomCode);

    if (onChange) {
      onChange(formatLocation(block, newFloorKey, nextRoomCode));
    }
  };

  const handleRoomSelect = (roomCode) => {
    if (roomCode === '__custom__') {
      setIsCustomRoom(true);
      setSelectedRoomCode('__custom__');
      if (onChange) {
        onChange(formatLocation(block, floor, '__custom__', customRoomText));
      }
      return;
    }

    setIsCustomRoom(false);
    setCustomRoomText('');
    setSelectedRoomCode(roomCode);
    if (onChange) {
      onChange(formatLocation(block, floor, roomCode));
    }
  };

  const handleCustomRoomInput = (text) => {
    setCustomRoomText(text);
    if (onChange) {
      onChange(formatLocation(block, floor, '__custom__', text));
    }
  };

  const floorShortLabel = (fKey) => {
    if (t?.tickets?.floors?.[fKey]) return t.tickets.floors[fKey];
    return CAMPUS_FLOORS[fKey]?.label || fKey;
  };

  const buttonStyle = (active) => ({
    padding: '9px 8px',
    borderRadius: '10px',
    border: active ? '2px solid var(--primary)' : '1px solid var(--border-color)',
    background: active ? 'var(--primary)' : 'var(--bg-card)',
    color: active ? '#ffffff' : 'var(--text-main)',
    fontSize: '12.5px',
    fontWeight: active ? '700' : '600',
    cursor: 'pointer',
    transition: 'all 0.14s ease',
    textAlign: 'center',
    lineHeight: 1.2
  });

  const labelStyle = {
    fontSize: '11.5px',
    fontWeight: '700',
    color: 'var(--text-muted)',
    display: 'block',
    marginBottom: '6px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {(department === 'storage' || department === 'stationary') && (
        <div style={{ fontSize: '11.5px', color: 'var(--primary)', fontWeight: '600' }}>
          {t?.tickets?.storageDeliveryRoom || 'Delivery Destination Room'}
        </div>
      )}

      {/* 1. Block (4 buttons) */}
      <div>
        <label style={labelStyle}>
          {t?.tickets?.block || 'Block'}
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          {BLOCKS_LIST.map((bKey) => {
            const isSelected = block === bKey;
            const bMeta = CAMPUS_BLOCKS[bKey];
            return (
              <button
                key={bKey}
                type="button"
                onClick={() => handleBlockSelect(bKey)}
                style={buttonStyle(isSelected)}
              >
                {bMeta.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Floor (4 buttons) */}
      <div>
        <label style={labelStyle}>
          {t?.tickets?.floor || 'Floor'}
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          {FLOORS_LIST.map((fKey) => {
            const isSelected = floor === fKey;
            return (
              <button
                key={fKey}
                type="button"
                onClick={() => handleFloorSelect(fKey)}
                style={buttonStyle(isSelected)}
              >
                {floorShortLabel(fKey)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Room (single clean selector for the chosen Block & Floor) */}
      <div>
        <label style={labelStyle}>
          {t?.tickets?.specificLocation || 'Room'}
        </label>
        <select
          value={isCustomRoom ? '__custom__' : selectedRoomCode}
          onChange={(e) => handleRoomSelect(e.target.value)}
          style={{
            width: '100%',
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '10px 12px',
            color: 'var(--text-main)',
            fontSize: '13px',
            fontWeight: '600',
            outline: 'none',
            cursor: 'pointer',
            boxSizing: 'border-box'
          }}
        >
          <option value="">-- {t?.tickets?.specificLocation || 'Select Room'} --</option>
          {currentFloorRooms.map((r) => (
            <option key={r.code} value={r.code}>
              {r.code}{r.name ? ` — ${r.name}` : ''}
            </option>
          ))}
          <option value="__custom__">
            ✏️ {t?.tickets?.areaTypes?.other || 'Other / Type manually...'}
          </option>
        </select>

        {isCustomRoom && (
          <input
            type="text"
            required
            placeholder="e.g. Corridor, Entrance, Room 205..."
            value={customRoomText}
            onChange={(e) => handleCustomRoomInput(e.target.value)}
            style={{
              width: '100%',
              marginTop: '8px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '9px 12px',
              color: 'var(--text-main)',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        )}
      </div>
    </div>
  );
};
