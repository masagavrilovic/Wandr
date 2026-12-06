import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { User } from "../../user/entities/user.entity";
import { Activity } from "../../activity/entities/activity.entity";
import { Expense } from "../../budget/entities/expense.entity";

export enum TripStatus {
    PLANNING = 'Planning',
    ONGOING = 'Ongoing',
    FINISHED = 'Finished',
    CANCELED = 'Canceled',
}

@Entity()
export class Trip {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    destination: string;

    @Column({ type: 'date'})
    startDate: string;

    @Column({ type: 'date'})
    endDate: string;

    @Column({ type: 'varchar', nullable: true})
    imagePath?: string | null;

    @Column({ type: 'enum', enum: TripStatus, default: TripStatus.PLANNING })
    status: TripStatus;

    @Column({ unique: true })
    inviteCode: string;

    @Column({ type: 'char', length: 3 })
    baseCurrency: string;

    @ManyToOne(() => User, (user) => user.ownedTrips, { onDelete: 'CASCADE'})
    @JoinColumn({ name: 'ownerId' })
    owner: User;

    @Column()
    ownerId: number;

    @ManyToMany(() => User, (user) => user.trips)
    @JoinTable({
        name: 'trip_members',
        joinColumn: { name: 'tripId', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'userId', referencedColumnName: 'id' },
    })
    members: User[];

    @OneToMany(() => Activity, (activity) => activity.trip)
    activities: Activity[];

    @OneToMany(() => Expense, (expense) => expense.trip)
    expenses: Expense[];
}
