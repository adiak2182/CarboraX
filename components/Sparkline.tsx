import React from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { PricePoint } from '../types';

interface SparklineProps {
  data: PricePoint[];
  color: string;
  height?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({ data, color, height = 40 }) => {
  if (!data || data.length === 0) return null;
  
  return (
    <div style={{ height }} className="bg-charcoal-700">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke={color} 
            strokeWidth={3} 
            dot={false}
            isAnimationActive={false}
          />
          <YAxis domain={['dataMin', 'dataMax']} hide />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};